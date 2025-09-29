"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Copy, Loader2, AlertCircle, Brain, Zap, Shield, ArrowRight, CheckCircle, Menu, X } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import AuthButton from "@/components/auth-button"
import UsageIndicator from "@/components/usage-indicator"
import UpgradePrompt from "@/components/upgrade-prompt"
import type { User } from "@supabase/supabase-js"

export default function LogicLensApp() {
  const [inputText, setInputText] = useState("")
  const [analysisOutput, setAnalysisOutput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [usageStats, setUsageStats] = useState<any>(null)

  useEffect(() => {
    const supabase = createClient()

    // Get initial user
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      if (user) {
        fetchUsageStats()
      }
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchUsageStats()
      } else {
        setUsageStats(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchUsageStats = async () => {
    try {
      const response = await fetch("/api/usage")
      if (response.ok) {
        const stats = await response.json()
        setUsageStats(stats)
      }
    } catch (error) {
      console.error("Error fetching usage stats:", error)
    }
  }

  const wordCount = inputText
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length
  const charCount = inputText.length

  const handleAnalysis = async () => {
    if (!inputText.trim()) {
      setError("Please enter some text to analyze.")
      return
    }

    setIsLoading(true)
    setError("")
    setAnalysisOutput("")

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: inputText }),
      })

      const data = await response.json()

      if (response.status === 429) {
        setError(data.error)
        if (data.requiresAuth) {
          toast({
            title: "Sign up required",
            description: "Create an account to get more daily scans!",
            action: (
              <Button variant="outline" size="sm" asChild>
                <a href="/auth/signup">Sign Up</a>
              </Button>
            ),
          })
        } else if (data.usageInfo) {
          // Update usage stats after hitting limit
          setUsageStats(data.usageInfo)
        }
        return
      }

      if (!response.ok) {
        throw new Error(data.error || `Analysis failed: ${response.statusText}`)
      }

      setAnalysisOutput(data.analysis)

      if (user) {
        fetchUsageStats()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred during analysis.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleClear = () => {
    setInputText("")
    setAnalysisOutput("")
    setError("")
  }

  const handleCopyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(analysisOutput)
      toast({
        title: "Copied to clipboard",
        description: "Analysis results have been copied to your clipboard.",
      })
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Unable to copy to clipboard. Please select and copy manually.",
        variant: "destructive",
      })
    }
  }

  const scrollToAnalysis = () => {
    const analysisSection = document.getElementById("analysis-section")
    if (analysisSection) {
      analysisSection.scrollIntoView({ behavior: "smooth" })
    }
  }

  const formatAnalysis = (text: string) => {
    return text.split("\n").map((line, index) => {
      // Handle numbered lists
      if (/^\d+[.)]/.test(line)) {
        return (
          <li key={index} className="ml-4 mb-2">
            {line.replace(/^\d+[.)]/, "")}
          </li>
        )
      }
      // Handle bullet points
      if (/^[*\-•]/.test(line)) {
        return (
          <li key={index} className="ml-4 mb-2">
            {line.replace(/^[*\-•]/, "")}
          </li>
        )
      }
      // Handle bold text
      const boldText = line.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      return <p key={index} className="mb-2" dangerouslySetInnerHTML={{ __html: boldText }} />
    })
  }

  return (
    <div className="min-h-screen bg-background gradient-bg">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <nav className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <Brain className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold text-foreground">LogicLens</span>
            </div>
            <div className="hidden md:flex items-center space-x-8">
              <button
                onClick={scrollToAnalysis}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Try Analysis
              </button>
              <a href="#about" className="text-muted-foreground hover:text-foreground transition-colors">
                About
              </a>
              <a href="/pricing" className="text-muted-foreground hover:text-foreground transition-colors">
                Pricing
              </a>
              <AuthButton user={user} />
            </div>
            <div className="md:hidden">
              <Button variant="ghost" size="sm" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </nav>
          {isMobileMenuOpen && (
            <div className="md:hidden mt-4 pb-4 border-t border-border/50">
              <div className="flex flex-col space-y-4 pt-4">
                <button
                  onClick={() => {
                    scrollToAnalysis()
                    setIsMobileMenuOpen(false)
                  }}
                  className="text-left text-muted-foreground hover:text-foreground transition-colors"
                >
                  Try Analysis
                </button>
                <a
                  href="#about"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  About
                </a>
                <a
                  href="/pricing"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Pricing
                </a>
                <div className="pt-2">
                  <AuthButton user={user} />
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <section className="relative py-20 px-6">
        <div className="absolute inset-0 grid-pattern"></div>
        <div className="container mx-auto text-center relative z-10">
          <div className="max-w-4xl mx-auto space-y-8">
            <h1 className="text-5xl md:text-7xl font-bold text-balance leading-tight">
              AI-powered <span className="text-primary">logical analysis</span> for your text
            </h1>
            <p className="text-xl text-muted-foreground text-balance max-w-2xl mx-auto leading-relaxed">
              Identify logical fallacies and reasoning errors in your writing with AI-powered analysis. An experimental
              tool for improving critical thinking and argumentation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button size="lg" className="text-lg px-8 py-6" onClick={scrollToAnalysis}>
                Try the prototype <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="text-lg px-8 py-6 bg-transparent"
                onClick={scrollToAnalysis}
              >
                View examples
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="analysis-section" className="py-20 px-6">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Analyze Your Text</h2>
            <p className="text-muted-foreground text-lg">
              Paste your content below and get AI-powered logical analysis. This is an experimental prototype.
            </p>
          </div>

          <Alert className="max-w-4xl mx-auto mb-12 border-amber-500/50 bg-amber-500/10">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <AlertDescription className="text-sm leading-relaxed">
              <strong className="text-amber-700">Important Limitations:</strong> LogicLens is an LLM-based tool with
              inherent limitations. It may make inaccurate claims about its own capabilities or validation when
              analyzing self-referential content.
              <strong> It cannot prove its own accuracy</strong> and should be treated as a tool for identifying{" "}
              <em>potential</em> logical issues, not as an authoritative source. Always independently verify its
              analysis and use critical thinking when evaluating results.
            </AlertDescription>
          </Alert>

          <div className="max-w-4xl mx-auto mb-8 space-y-4">
            <UsageIndicator user={user} />
            {usageStats && (
              <UpgradePrompt
                dailyUsed={usageStats.dailyUsed}
                dailyLimit={usageStats.dailyLimit}
                subscriptionTier={usageStats.subscriptionTier}
              />
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
            {/* Input Column */}
            <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Zap className="h-5 w-5 text-primary" />
                  <span>Input Text</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="Paste your business plan, proposal, academic paper, or any argument here for logical analysis..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="min-h-[400px] resize-y bg-background/50 border-border/50"
                />
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                  <span>
                    {charCount.toLocaleString()} characters • {wordCount.toLocaleString()} words
                  </span>
                </div>
                <div className="flex gap-3">
                  <Button
                    onClick={handleAnalysis}
                    disabled={isLoading || !inputText.trim()}
                    className="flex-1 text-lg py-6"
                    size="lg"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Brain className="mr-2 h-5 w-5" />
                        Analyze Logic
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={handleClear} disabled={isLoading} size="lg">
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Output Column */}
            <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <CardTitle className="flex items-center space-x-2">
                  <CheckCircle className="h-5 w-5 text-primary" />
                  <span>Analysis Results</span>
                </CardTitle>
                {analysisOutput && (
                  <Button variant="outline" size="sm" onClick={handleCopyToClipboard}>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {error && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {isLoading && (
                  <div className="flex items-center justify-center py-20">
                    <div className="text-center space-y-4">
                      <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
                      <p className="text-muted-foreground text-lg">Analyzing logical structure...</p>
                      <p className="text-sm text-muted-foreground">This may take a few moments</p>
                    </div>
                  </div>
                )}

                {analysisOutput && !isLoading && (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <div className="space-y-3 text-sm leading-relaxed">{formatAnalysis(analysisOutput)}</div>
                  </div>
                )}

                {!analysisOutput && !isLoading && !error && (
                  <div className="text-center py-20 text-muted-foreground">
                    <Brain className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg mb-2">Ready for analysis</p>
                    <p>Your detailed logical analysis will appear here</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-20 px-6 border-t border-border/50">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-6 text-balance">See LogicLens in Action</h2>
            <p className="text-xl text-muted-foreground text-balance max-w-3xl mx-auto leading-relaxed">
              Test LogicLens accuracy with our validation suite. These examples demonstrate the system's ability to
              identify logical fallacies and validate sound reasoning.
            </p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-12 max-w-7xl mx-auto">
            {/* Tests with Known Logical Errors */}
            <div className="space-y-6">
              <div className="text-center mb-8">
                <div className="inline-flex items-center space-x-3 bg-destructive/10 px-6 py-3 rounded-full border border-destructive/20">
                  <AlertCircle className="h-5 w-5 text-destructive" />
                  <span className="font-semibold text-destructive">Logical Fallacy Tests</span>
                </div>
                <p className="text-sm text-muted-foreground mt-3">
                  These examples contain logical errors that LogicLens should identify
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    title: "Multiple Fallacies",
                    fallacies: "Ad Hominem • Non Sequitur • Hasty Generalization",
                    content:
                      "Senator Johnson's healthcare proposal is completely wrong because he was caught speeding last year. Anyone who can't follow traffic laws clearly can't be trusted to make decisions about healthcare policy. We should reject his entire healthcare plan based on his poor driving record.",
                    expectedAnalysis:
                      "Should identify: 1) Ad Hominem Fallacy - attacking person rather than proposal merits, 2) Non Sequitur - traffic violations don't logically connect to healthcare policy competence, 3) Hasty Generalization - single incident used to judge overall trustworthiness",
                  },
                  {
                    title: "False Dichotomy",
                    fallacies: "False Dilemma • Black-and-White Thinking",
                    content:
                      "We must choose between complete economic freedom or total government control. There are only two options: either we eliminate all business regulations and let the free market decide everything, or we have the government control every aspect of the economy. Any middle ground is impossible and unrealistic.",
                  },
                  {
                    title: "Circular Reasoning",
                    fallacies: "Begging the Question • Circular Logic",
                    content:
                      "Our new product is the best on the market because it's superior to all competitors. We know it's superior because our market research shows it's the best available option. The research is reliable because it was conducted on the best product in the market.",
                  },
                  {
                    title: "Appeal to False Authority",
                    fallacies: "Appeal to Authority • Irrelevant Expertise",
                    content:
                      "Climate change isn't real because my uncle Bob, who works at a gas station, says it's all made up by scientists who want research funding. Bob has been working with cars for 30 years, so he knows more about atmospheric science than those so-called climate experts with their fancy degrees.",
                  },
                  {
                    title: "Straw Man Argument",
                    fallacies: "Straw Man • Misrepresentation",
                    content:
                      "Environmentalists want to ban all cars and force everyone to walk everywhere, even in emergencies. They think people should never use any technology and want us all to live in caves. This extreme position shows why we shouldn't listen to any environmental concerns about transportation.",
                  },
                ].map((test, index) => (
                  <Card
                    key={index}
                    className="border-destructive/20 bg-destructive/5 hover:bg-destructive/10 transition-colors"
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h4 className="font-semibold text-lg mb-2">{test.title}</h4>
                          <div className="flex flex-wrap gap-2 mb-3">
                            {test.fallacies.split(" • ").map((fallacy, i) => (
                              <span
                                key={i}
                                className="text-xs bg-destructive/20 text-destructive px-2 py-1 rounded-full"
                              >
                                {fallacy}
                              </span>
                            ))}
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(test.content)
                            toast({
                              title: "Test copied",
                              description: "Paste it into the analysis section above to test LogicLens",
                            })
                          }}
                          className="shrink-0"
                        >
                          <Copy className="mr-2 h-3 w-3" />
                          Test
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-4">{test.content}</p>
                      {test.expectedAnalysis && (
                        <div className="text-xs text-muted-foreground bg-background/50 p-3 rounded border border-border/50">
                          <strong>Expected Analysis:</strong> {test.expectedAnalysis}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Tests with Sound Logic */}
            <div className="space-y-6">
              <div className="text-center mb-8">
                <div className="inline-flex items-center space-x-3 bg-green-500/10 px-6 py-3 rounded-full border border-green-500/20">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="font-semibold text-green-600">Sound Reasoning Tests</span>
                </div>
                <p className="text-sm text-muted-foreground mt-3">
                  These examples use valid logic that should pass without errors
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    title: "Valid Deductive Reasoning",
                    structure: "Syllogistic Logic • Premise-Conclusion",
                    content:
                      "All software applications require regular security updates to protect against newly discovered vulnerabilities. Our company's customer management system is a software application. Therefore, our customer management system requires regular security updates to maintain protection against vulnerabilities.",
                  },
                  {
                    title: "Evidence-Based Argument",
                    structure: "Data-Driven • Logical Inference",
                    content:
                      "Based on our quarterly sales data showing a 15% increase in mobile purchases and user analytics indicating 68% of our traffic now comes from mobile devices, we should prioritize mobile optimization for our e-commerce platform. This investment aligns with demonstrated user behavior patterns and revenue trends.",
                  },
                  {
                    title: "Balanced Risk Assessment",
                    structure: "Cost-Benefit Analysis • Risk Mitigation",
                    content:
                      "While implementing AI automation could reduce operational costs by an estimated 20%, we must also consider potential risks including job displacement, initial implementation costs, and the need for employee retraining. A phased approach would allow us to measure benefits while mitigating risks through gradual transition and workforce development programs.",
                  },
                  {
                    title: "Problem-Solution Logic",
                    structure: "Causal Analysis • Targeted Solution",
                    content:
                      "Our customer support response time has increased to an average of 48 hours, leading to decreased customer satisfaction scores. Analysis shows this is due to a 40% increase in support tickets without corresponding staff increases. We propose hiring two additional support specialists and implementing a ticket prioritization system to reduce response times to our target of 24 hours.",
                  },
                  {
                    title: "Valid Conditional Logic",
                    structure: "If-Then Reasoning • Modus Ponens",
                    content:
                      "If our website's loading speed exceeds 3 seconds, we will lose potential customers according to industry research. Our current loading speed is 4.2 seconds. Therefore, we are likely losing potential customers due to slow loading times. Optimizing our website's performance should improve customer retention and conversion rates.",
                  },
                ].map((test, index) => (
                  <Card
                    key={index}
                    className="border-green-500/20 bg-green-500/5 hover:bg-green-500/10 transition-colors"
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h4 className="font-semibold text-lg mb-2">{test.title}</h4>
                          <div className="flex flex-wrap gap-2 mb-3">
                            {test.structure.split(" • ").map((structure, i) => (
                              <span key={i} className="text-xs bg-green-500/20 text-green-600 px-2 py-1 rounded-full">
                                {structure}
                              </span>
                            ))}
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(test.content)
                            toast({
                              title: "Test copied",
                              description: "Paste it into the analysis section above to test LogicLens",
                            })
                          }}
                          className="shrink-0"
                        >
                          <Copy className="mr-2 h-3 w-3" />
                          Test
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{test.content}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-16 text-center">
            <Card className="max-w-3xl mx-auto border-primary/30 bg-primary/5">
              <CardContent className="p-8">
                <h3 className="text-2xl font-bold mb-4">Validation Success Criteria</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-destructive rounded-full"></div>
                      <span className="text-sm">
                        <strong>Fallacy Tests:</strong> Should identify specific logical errors with explanations
                      </span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm">
                        <strong>Sound Logic Tests:</strong> Should find no significant logical errors
                      </span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-primary rounded-full"></div>
                      <span className="text-sm">
                        <strong>Target Accuracy:</strong> 90%+ correct identification rate
                      </span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-primary rounded-full"></div>
                      <span className="text-sm">
                        <strong>Analysis Quality:</strong> Detailed explanations with specific reasoning
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section id="about" className="py-20 px-6 border-t border-border/50">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">About This Prototype</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              An experimental AI tool for identifying logical errors and improving reasoning
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="border-border/50 bg-card/50 backdrop-blur-sm text-center p-8">
              <Brain className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">AI-Powered Analysis</h3>
              <p className="text-muted-foreground">
                Uses Google's Gemini AI to identify logical fallacies and reasoning errors
              </p>
            </Card>

            <Card className="border-border/50 bg-card/50 backdrop-blur-sm text-center p-8">
              <Zap className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">Quick Feedback</h3>
              <p className="text-muted-foreground">Get logical analysis feedback in under a minute</p>
            </Card>

            <Card className="border-border/50 bg-card/50 backdrop-blur-sm text-center p-8">
              <Shield className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">Privacy Focused</h3>
              <p className="text-muted-foreground">
                Your text is processed through secure API calls and not permanently stored
              </p>
            </Card>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 py-12 px-6">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <Brain className="h-6 w-6 text-primary" />
              <span className="text-lg font-semibold">LogicLens</span>
            </div>
            <div className="flex space-x-6 text-sm text-muted-foreground">
              <a href="#about" className="hover:text-foreground transition-colors">
                About
              </a>
              <a href="mailto:contact@logiclens.dev" className="hover:text-foreground transition-colors">
                Contact
              </a>
              <a href="/pricing" className="hover:text-foreground transition-colors">
                Pricing
              </a>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-border/50 text-center text-sm text-muted-foreground">
            © 2025 LogicLens. An experimental AI prototype for logical analysis.
          </div>
        </div>
      </footer>
    </div>
  )
}
