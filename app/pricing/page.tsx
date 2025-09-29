import { createClient } from "@/lib/supabase/server"
import { getSubscriptionPlans, getUserSubscription } from "@/lib/subscription"
import PricingPlans from "@/components/pricing-plans"

export default async function PricingPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const plans = await getSubscriptionPlans()
  const currentSubscription = user ? await getUserSubscription(user.id) : null

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold mb-4">Choose Your Plan</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Get more daily scans and advanced features with our premium plans
          </p>
        </div>

        <PricingPlans plans={plans} currentSubscription={currentSubscription} user={user} />
      </div>
    </div>
  )
}
