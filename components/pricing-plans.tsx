"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Check, Crown, Zap, Star } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import type { SubscriptionPlan, UserSubscription } from "@/lib/subscription"
import type { User } from "@supabase/supabase-js"

interface PricingPlansProps {
  plans: SubscriptionPlan[]
  currentSubscription: UserSubscription | null
  user: User | null
}

export default function PricingPlans({ plans, currentSubscription, user }: PricingPlansProps) {
  const [isYearly, setIsYearly] = useState(false)
  const [loading, setLoading] = useState<string | null>(null)

  const handleSubscribe = async (planId: string, planName: string) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to subscribe to a plan.",
        variant: "destructive",
      })
      return
    }

    setLoading(planId)

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          planId,
          billingCycle: isYearly ? "yearly" : "monthly",
        }),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Subscription successful!",
          description: `You've successfully subscribed to the ${planName} plan.`,
        })
        // Refresh the page to show updated subscription
        window.location.reload()
      } else {
        throw new Error(result.error || "Subscription failed")
      }
    } catch (error) {
      toast({
        title: "Subscription failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(null)
    }
  }

  const getPlanIcon = (planName: string) => {
    switch (planName.toLowerCase()) {
      case "free":
        return <Zap className="h-6 w-6" />
      case "premium":
        return <Crown className="h-6 w-6" />
      case "pro":
        return <Star className="h-6 w-6" />
      default:
        return <Zap className="h-6 w-6" />
    }
  }

  const isCurrentPlan = (planId: string) => {
    return currentSubscription?.plan_id === planId
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Billing Toggle */}
      <div className="flex items-center justify-center gap-4 mb-12">
        <span className={`text-sm ${!isYearly ? "font-semibold" : "text-muted-foreground"}`}>Monthly</span>
        <Switch checked={isYearly} onCheckedChange={setIsYearly} />
        <span className={`text-sm ${isYearly ? "font-semibold" : "text-muted-foreground"}`}>Yearly</span>
        {isYearly && (
          <Badge variant="secondary" className="ml-2">
            Save 17%
          </Badge>
        )}
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => {
          const price = isYearly ? plan.price_yearly : plan.price_monthly
          const monthlyPrice = isYearly ? plan.price_yearly / 12 : plan.price_monthly
          const isPopular = plan.name.toLowerCase() === "premium"
          const isCurrent = isCurrentPlan(plan.id)

          return (
            <Card
              key={plan.id}
              className={`relative ${isPopular ? "border-primary shadow-lg scale-105" : ""} ${isCurrent ? "ring-2 ring-primary" : ""}`}
            >
              {isPopular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
                </div>
              )}

              {isCurrent && (
                <div className="absolute -top-4 right-4">
                  <Badge variant="outline" className="bg-background">
                    Current Plan
                  </Badge>
                </div>
              )}

              <CardHeader className="text-center pb-8">
                <div className="flex justify-center mb-4">{getPlanIcon(plan.name)}</div>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription className="text-base">
                  {plan.daily_scans_limit === 5 && "Perfect for trying out LogicLens"}
                  {plan.daily_scans_limit === 100 && "Great for regular users"}
                  {plan.daily_scans_limit === 500 && "For power users and teams"}
                </CardDescription>
                <div className="pt-4">
                  <div className="text-4xl font-bold">
                    ${monthlyPrice.toFixed(2)}
                    <span className="text-lg font-normal text-muted-foreground">/month</span>
                  </div>
                  {isYearly && plan.price_yearly > 0 && (
                    <div className="text-sm text-muted-foreground">Billed ${price.toFixed(2)} yearly</div>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="space-y-3">
                  {plan.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <Check className="h-4 w-4 text-green-500 shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>

                <Button
                  className="w-full"
                  variant={isPopular ? "default" : "outline"}
                  disabled={loading === plan.id || isCurrent}
                  onClick={() => handleSubscribe(plan.id, plan.name)}
                >
                  {loading === plan.id
                    ? "Processing..."
                    : isCurrent
                      ? "Current Plan"
                      : plan.name === "Free"
                        ? "Get Started"
                        : `Subscribe to ${plan.name}`}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* FAQ or Additional Info */}
      <div className="mt-16 text-center">
        <p className="text-sm text-muted-foreground">
          All plans include our core logical analysis features. Cancel anytime. No hidden fees.
        </p>
      </div>
    </div>
  )
}
