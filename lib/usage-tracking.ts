import { createClient } from "@/lib/supabase/server"

export interface UserProfile {
  id: string
  email: string
  full_name: string | null
  subscription_tier: "free" | "premium"
  subscription_expires_at: string | null
  daily_scans_used: number
  daily_scans_limit: number
  last_reset_date: string
  created_at: string
  updated_at: string
}

export interface UsageLog {
  id: string
  user_id: string
  scan_type: string
  input_text: string
  output_result: string | null
  tokens_used: number
  created_at: string
}

// Get user profile and check/reset daily usage
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const supabase = await createClient()

  // First, check and reset usage if needed
  await supabase.rpc("check_and_reset_user_usage", { user_uuid: userId })

  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single()

  if (error) {
    console.error("Error fetching user profile:", error)
    return null
  }

  return data
}

// Check if user can perform a scan
export async function canUserScan(
  userId: string,
): Promise<{ canScan: boolean; reason?: string; profile?: UserProfile }> {
  const profile = await getUserProfile(userId)

  if (!profile) {
    return { canScan: false, reason: "User profile not found" }
  }

  // Check if user has reached daily limit
  if (profile.daily_scans_used >= profile.daily_scans_limit) {
    return {
      canScan: false,
      reason: `Daily limit of ${profile.daily_scans_limit} scans reached. Limit resets at midnight.`,
      profile,
    }
  }

  return { canScan: true, profile }
}

// Log usage and increment counter
export async function logUsage(
  userId: string,
  inputText: string,
  outputResult: string,
  tokensUsed = 0,
): Promise<boolean> {
  const supabase = await createClient()

  try {
    // Log the usage
    const { error: logError } = await supabase.from("usage_logs").insert({
      user_id: userId,
      scan_type: "logic_analysis",
      input_text: inputText,
      output_result: outputResult,
      tokens_used: tokensUsed,
    })

    if (logError) {
      console.error("Error logging usage:", logError)
      return false
    }

    // Increment daily usage counter
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        daily_scans_used: supabase.raw("daily_scans_used + 1"),
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (updateError) {
      console.error("Error updating usage counter:", updateError)
      return false
    }

    return true
  } catch (error) {
    console.error("Error in logUsage:", error)
    return false
  }
}

// Get usage statistics for a user
export async function getUserUsageStats(userId: string): Promise<{
  dailyUsed: number
  dailyLimit: number
  totalScans: number
  subscriptionTier: string
} | null> {
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from("profiles")
    .select("daily_scans_used, daily_scans_limit, subscription_tier")
    .eq("id", userId)
    .single()

  const { count: totalScans } = await supabase
    .from("usage_logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)

  if (!profile) return null

  return {
    dailyUsed: profile.daily_scans_used,
    dailyLimit: profile.daily_scans_limit,
    totalScans: totalScans || 0,
    subscriptionTier: profile.subscription_tier,
  }
}

// Anonymous usage tracking (for users without accounts)
let anonymousUsageCount = 0
const ANONYMOUS_DAILY_LIMIT = 1

export function canAnonymousUserScan(): { canScan: boolean; reason?: string } {
  if (anonymousUsageCount >= ANONYMOUS_DAILY_LIMIT) {
    return {
      canScan: false,
      reason: "You have used your free scan for today. Please sign up for an account to get more daily scans.",
    }
  }

  return { canScan: true }
}

export function logAnonymousUsage(): void {
  anonymousUsageCount++
}

// Reset anonymous usage (this would typically be done by a cron job)
export function resetAnonymousUsage(): void {
  anonymousUsageCount = 0
}
