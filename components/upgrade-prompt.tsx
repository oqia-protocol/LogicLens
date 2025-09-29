"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Crown, ArrowRight } from "lucide-react"
import Link from "next/link"

interface UpgradePromptProps {
  dailyUsed: number
  dailyLimit: number
  subscriptionTier: string
}

export default function UpgradePrompt({ dailyUsed, dailyLimit, subscriptionTier }: UpgradePromptProps) {
  const isAtLimit = dailyUsed >= dailyLimit
  const isNearLimit = dailyUsed / dailyLimit >= 0.8

  if (subscriptionTier === "premium" || (!isAtLimit && !isNearLimit)) {
    return null
  }

  return (
    <Card className="border-primary/50 bg-gradient-to-r from-primary/10 to-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Crown className="h-5 w-5 text-primary" />
          {isAtLimit ? "Daily Limit Reached" : "Upgrade to Premium"}
        </CardTitle>
        <CardDescription>
          {isAtLimit
            ? "You've used all your daily scans. Upgrade to get more!"
            : "You're running low on daily scans. Get unlimited access with Premium."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="text-sm text-muted-foreground">Premium benefits:</div>
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>• 100 daily scans (vs {dailyLimit} free)</li>
            <li>• Advanced analysis features</li>
            <li>• Priority support</li>
            <li>• Export results</li>
          </ul>
          <Button asChild className="w-full">
            <Link href="/pricing">
              Upgrade to Premium
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
