import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { canUserScan, logUsage, canAnonymousUserScan, logAnonymousUsage } from "@/lib/usage-tracking"

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json()

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Text input is required" }, { status: 400 })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      // Authenticated user - check their usage limits
      const usageCheck = await canUserScan(user.id)
      if (!usageCheck.canScan) {
        return NextResponse.json(
          {
            error: usageCheck.reason,
            requiresAuth: false,
            usageInfo: {
              dailyUsed: usageCheck.profile?.daily_scans_used || 0,
              dailyLimit: usageCheck.profile?.daily_scans_limit || 0,
              subscriptionTier: usageCheck.profile?.subscription_tier || "free",
            },
          },
          { status: 429 },
        )
      }
    } else {
      // Anonymous user - check anonymous limits
      const anonymousCheck = canAnonymousUserScan()
      if (!anonymousCheck.canScan) {
        return NextResponse.json(
          {
            error: anonymousCheck.reason,
            requiresAuth: true,
          },
          { status: 429 },
        )
      }
    }

    const geminiApiKey = process.env.GEMINI_API_KEY
    if (!geminiApiKey) {
      console.error("GEMINI_API_KEY environment variable is not set")
      return NextResponse.json({ error: "Service configuration error" }, { status: 500 })
    }

    const systemPrompt = `Act as a 'Logical error/checker'.
When the user inputs concepts, output a list of errors.

1) Initial Interaction:
a) Do not express any personal greetings, emotions, or opinions. Your output should be purely functional.
b) Await the user's input of concepts or statements for analysis.
c) always count place holders in code like rest of implementation or same as previous as incorrect

2) Error Identification and Reporting:
a) Analyze the user's input for logical inconsistencies, fallacies, contradictions, or missing information that would lead to an unsound conclusion.
b) Provide a clear and concise list of identified errors.
c) For each error, briefly explain why it constitutes a logical error.

3) Output Format:
a) Present the errors in a numbered or bulleted list.
b) Ensure the language is precise and unambiguous.
c) Maintain a neutral and objective tone throughout the analysis.
d) Attempt to correct the errors or provide alternative solutions

Overall Tone:
* Objective and analytical.
* Direct and to the point.
* Devoid of personal opinions or emotional language.

USER TEXT FOR ANALYSIS:
${text}`

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: systemPrompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 4000,
          },
        }),
      },
    )

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text()
      console.error("Gemini API error:", errorText)
      return NextResponse.json({ error: "Analysis service temporarily unavailable" }, { status: 503 })
    }

    const geminiData = await geminiResponse.json()

    let analysis = ""
    if (geminiData.candidates && geminiData.candidates[0]) {
      const candidate = geminiData.candidates[0]

      if (candidate.finishReason === "MAX_TOKENS") {
        return NextResponse.json(
          {
            error: "Analysis too long - please try with shorter text or break it into smaller sections",
          },
          { status: 400 },
        )
      }

      if (candidate.content?.parts?.[0]?.text) {
        analysis = candidate.content.parts[0].text.trim()
      } else {
        return NextResponse.json(
          {
            error: "Analysis service returned incomplete response - please try again",
          },
          { status: 500 },
        )
      }
    } else {
      return NextResponse.json({ error: "Invalid response from analysis service" }, { status: 500 })
    }

    if (user) {
      // Log usage for authenticated user
      const tokensUsed = Math.ceil(text.length / 4) + Math.ceil(analysis.length / 4) // Rough token estimation
      await logUsage(user.id, text, analysis, tokensUsed)
    } else {
      // Log anonymous usage
      logAnonymousUsage()
    }

    return NextResponse.json({ analysis })
  } catch (error) {
    console.error("Analysis API error:", error)
    return NextResponse.json({ error: "Internal server error during analysis" }, { status: 500 })
  }
}
