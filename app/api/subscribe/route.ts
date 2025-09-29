import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createSubscription } from "@/lib/subscription"

export async function POST(request: NextRequest) {
  try {
    const { planId, billingCycle } = await request.json()

    if (!planId) {
      return NextResponse.json({ error: "Plan ID is required" }, { status: 400 })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    // Check if user already has an active subscription
    const { data: existingSubscription } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single()

    if (existingSubscription) {
      return NextResponse.json(
        {
          error: "You already have an active subscription. Please cancel your current subscription first.",
        },
        { status: 400 },
      )
    }

    const result = await createSubscription(user.id, planId, billingCycle)

    if (result.success) {
      return NextResponse.json({
        success: true,
        subscription: result.subscription,
      })
    } else {
      return NextResponse.json(
        {
          error: result.error || "Failed to create subscription",
        },
        { status: 400 },
      )
    }
  } catch (error) {
    console.error("Subscribe API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
