'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { LanguageSelector } from '@/components/language-selector'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-[#1a1f3a] flex flex-col">
      {/* Navigation */}
      <nav className="fixed w-full top-0 z-50 backdrop-blur-sm bg-background/80 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">AI</span>
            </div>
            <span className="font-bold text-xl">Interview</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-muted-foreground hover:text-foreground transition">Features</a>
              <a href="#how-it-works" className="text-muted-foreground hover:text-foreground transition">How It Works</a>
              <a href="#pricing" className="text-muted-foreground hover:text-foreground transition">Pricing</a>
            </div>
            <LanguageSelector />
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <h1 className="text-5xl md:text-7xl font-bold text-balance leading-tight">
                  Master Your <span className="text-primary">Interview</span> Skills
                </h1>
                <p className="text-xl text-muted-foreground text-balance leading-relaxed">
                  Practice with AI-powered mock interviews. Get real-time feedback on your technical skills, communication, problem-solving abilities, and confidence.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/interview/setup">
                  <Button className="w-full sm:w-auto px-8 py-6 text-lg bg-primary hover:bg-primary/90">
                    Start Practicing
                  </Button>
                </Link>
                <button className="w-full sm:w-auto px-8 py-6 border border-border text-foreground hover:bg-card transition rounded-lg font-medium">
                  Watch Demo
                </button>
              </div>

              {/* Features List */}
              <div className="space-y-4 pt-8">
                <p className="text-sm text-muted-foreground font-semibold uppercase tracking-wide">Features</p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                      <div className="w-2 h-2 bg-primary rounded-full" />
                    </div>
                    <span className="text-foreground">AI-powered mock interviews with realistic questions</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                      <div className="w-2 h-2 bg-primary rounded-full" />
                    </div>
                    <span className="text-foreground">Real-time feedback on 5 key metrics</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                      <div className="w-2 h-2 bg-primary rounded-full" />
                    </div>
                    <span className="text-foreground">Detailed analytics and performance reports</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                      <div className="w-2 h-2 bg-primary rounded-full" />
                    </div>
                    <span className="text-foreground">Track your progress over time</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Visual */}
            <div className="hidden md:flex items-center justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/0 rounded-3xl blur-3xl" />
                <div className="relative bg-card border border-border rounded-2xl p-8 space-y-6">
                  <div className="space-y-4">
                    <div className="h-3 bg-primary/20 rounded-full w-3/4" />
                    <div className="h-3 bg-primary/20 rounded-full w-5/6" />
                    <div className="h-3 bg-primary/20 rounded-full w-2/3" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-background rounded-lg p-4 border border-border">
                      <div className="text-sm text-muted-foreground mb-2">Technical Skills</div>
                      <div className="text-2xl font-bold text-primary">85%</div>
                    </div>
                    <div className="bg-background rounded-lg p-4 border border-border">
                      <div className="text-sm text-muted-foreground mb-2">Communication</div>
                      <div className="text-2xl font-bold text-primary">92%</div>
                    </div>
                    <div className="bg-background rounded-lg p-4 border border-border">
                      <div className="text-sm text-muted-foreground mb-2">Problem Solving</div>
                      <div className="text-2xl font-bold text-primary">78%</div>
                    </div>
                    <div className="bg-background rounded-lg p-4 border border-border">
                      <div className="text-sm text-muted-foreground mb-2">Confidence</div>
                      <div className="text-2xl font-bold text-primary">88%</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="border-t border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">10k+</div>
                <p className="text-muted-foreground">Active Users</p>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">50k+</div>
                <p className="text-muted-foreground">Interviews Completed</p>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">95%</div>
                <p className="text-muted-foreground">Success Rate</p>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">4.9/5</div>
                <p className="text-muted-foreground">User Rating</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-muted-foreground text-sm">
            <p>© 2024 Interview AI. Master your interview skills with AI-powered practice.</p>
          </div>
        </div>
      </main>
    </div>
  )
}
