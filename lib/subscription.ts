import { createClient } from "@/lib/supabase/server"

export interface SubscriptionPlan {
  id: string
  name: string
  price_monthly: number
  price_yearly: number
  daily_scans_limit: number
  features: string[]
  is_active: boolean
  created_at: string
}

export interface UserSubscription {
  id: string
  user_id: string
  plan_id: string
  status: "active" | "cancelled" | "expired" | "past_due"
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
  stripe_subscription_id: string | null
  stripe_customer_id: string | null
  created_at: string
  updated_at: string
  plan: SubscriptionPlan
}

// Get all available subscription plans
export async function getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("subscription_plans")
    .select("*")
    .eq("is_active", true)
    .order("price_monthly", { ascending: true })

  if (error) {
    console.error("Error fetching subscription plans:", error)
    return []
  }

  return data || []
}

// Get user's current subscription
export async function getUserSubscription(userId: string): Promise<UserSubscription | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("subscriptions")
    .select(`
      *,
      plan:subscription_plans(*)
    `)
    .eq("user_id", userId)
    .eq("status", "active")
    .single()

  if (error) {
    console.error("Error fetching user subscription:", error)
    return null
  }

  return data
}

// Create a new subscription (mock implementation - would integrate with Stripe)
export async function createSubscription(
  userId: string,
  planId: string,
  billingCycle: "monthly" | "yearly" = "monthly",
): Promise<{ success: boolean; subscription?: UserSubscription; error?: string }> {
  const supabase = await createClient()

  try {
    // In a real implementation, this would:
    // 1. Create Stripe customer if needed
    // 2. Create Stripe subscription
    // 3. Handle payment processing
    // 4. Store subscription details

    // For now, we'll create a mock subscription
    const periodEnd = new Date()
    if (billingCycle === "monthly") {
      periodEnd.setMonth(periodEnd.getMonth() + 1)
    } else {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1)
    }

    const { data, error } = await supabase
      .from("subscriptions")
      .insert({
        user_id: userId,
        plan_id: planId,
        status: "active",
        current_period_start: new Date().toISOString(),
        current_period_end: periodEnd.toISOString(),
        // In real implementation, these would come from Stripe
        stripe_subscription_id: `mock_sub_${Date.now()}`,
        stripe_customer_id: `mock_cus_${userId.slice(0, 8)}`,
      })
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, subscription: data }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

// Cancel subscription
export async function cancelSubscription(subscriptionId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient()

  try {
    // In real implementation, this would cancel the Stripe subscription
    const { error } = await supabase
      .from("subscriptions")
      .update({
        cancel_at_period_end: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", subscriptionId)

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}
