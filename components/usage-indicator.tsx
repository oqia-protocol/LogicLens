"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Zap, Crown, AlertCircle } from "lucide-react"

interface UsageStats {
  dailyUsed: number
  dailyLimit: number
  totalScans: number
  subscriptionTier: string
}

interface UsageIndicatorProps {
  user: any
}

export default function UsageIndicator({ user }: UsageIndicatorProps) {
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      fetchUsageStats()
    } else {
      setLoading(false)
    }
  }, [user])

  const fetchUsageStats = async () => {
    try {
      const response = await fetch("/api/usage")
      if (response.ok) {
        const stats = await response.json()
        setUsageStats(stats)
      }
    } catch (error) {
      console.error("Error fetching usage stats:", error)
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <Card className="border-amber-500/50 bg-amber-500/10">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-700">1 free scan remaining today</p>
              <p className="text-xs text-amber-600">Sign up for an account to get more daily scans</p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (loading || !usageStats) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="animate-pulse">
            <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
            <div className="h-2 bg-muted rounded w-full"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const usagePercentage = (usageStats.dailyUsed / usageStats.dailyLimit) * 100
  const isNearLimit = usagePercentage >= 80
  const isAtLimit = usageStats.dailyUsed >= usageStats.dailyLimit

  return (
    <Card
      className={`${isAtLimit ? "border-red-500/50 bg-red-500/10" : isNearLimit ? "border-amber-500/50 bg-amber-500/10" : ""}`}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {usageStats.subscriptionTier === "premium" ? (
              <Crown className="h-4 w-4 text-yellow-500" />
            ) : (
              <Zap className="h-4 w-4 text-blue-500" />
            )}
            <span className="text-sm font-medium">Daily Usage</span>
          </div>
          <Badge variant={usageStats.subscriptionTier === "premium" ? "default" : "secondary"}>
            {usageStats.subscriptionTier === "premium" ? "Premium" : "Free"}
          </Badge>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className={isAtLimit ? "text-red-600" : "text-muted-foreground"}>
              {usageStats.dailyUsed} / {usageStats.dailyLimit} scans used
            </span>
            <span className="text-xs text-muted-foreground">{usageStats.totalScans} total</span>
          </div>

          <Progress
            value={usagePercentage}
            className={`h-2 ${isAtLimit ? "[&>div]:bg-red-500" : isNearLimit ? "[&>div]:bg-amber-500" : ""}`}
          />

          {isAtLimit && (
            <p className="text-xs text-red-600">Daily limit reached. Resets at midnight or upgrade to Premium.</p>
          )}

          {isNearLimit && !isAtLimit && <p className="text-xs text-amber-600">You're approaching your daily limit.</p>}
        </div>
      </CardContent>
    </Card>
  )
}
