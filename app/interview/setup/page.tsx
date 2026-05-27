'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { RoleSelector } from '@/components/role-selector'
import { LevelSelector } from '@/components/level-selector'
import { TemplateSelector } from '@/components/template-selector'
import { QuestionCustomizer } from '@/components/question-customizer'
import { useInterview } from '@/contexts/interview-context'

export default function SetupPage() {
  const router = useRouter()
  const { createSession } = useInterview()
  const [step, setStep] = useState<'role' | 'level' | 'templates' | 'questions' | 'mode'>('role')
  const [selectedRole, setSelectedRole] = useState<string | null>(null)
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([])
  const [selectedMode, setSelectedMode] = useState<'chat' | 'video' | null>(null)

  const handleNext = () => {
    if (step === 'role' && selectedRole) {
      setStep('level')
    } else if (step === 'level' && selectedLevel) {
      setStep('templates')
    } else if (step === 'templates' && selectedTemplateId) {
      setStep('questions')
    } else if (step === 'questions' && selectedQuestionIds.length > 0) {
      setStep('mode')
    } else if (step === 'mode' && selectedMode) {
      createSession(selectedRole!, selectedLevel!, selectedMode!, selectedQuestionIds)
      router.push(selectedMode === 'video' ? '/interview/video' : '/interview/chat')
    }
  }

  const handleBack = () => {
    if (step === 'mode') {
      setStep('questions')
      setSelectedMode(null)
    } else if (step === 'questions') {
      setStep('templates')
    } else if (step === 'templates') {
      setStep('level')
      setSelectedTemplateId(null)
    } else if (step === 'level') {
      setStep('role')
      setSelectedLevel(null)
    }
  }

  const isNextDisabled = 
    (step === 'role' && !selectedRole) || 
    (step === 'level' && !selectedLevel) ||
    (step === 'templates' && !selectedTemplateId) ||
    (step === 'questions' && selectedQuestionIds.length === 0) ||
    (step === 'mode' && !selectedMode)

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-[#1a1f3a] flex flex-col select-none">
      {/* Header */}
      <header className="border-b border-border bg-[#0a0e27]/90">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">AI</span>
            </div>
            <span className="font-bold text-xl">Interview</span>
          </div>
          <button
            onClick={() => router.push('/')}
            className="text-muted-foreground hover:text-foreground transition text-sm cursor-pointer"
          >
            Exit
          </button>
        </div>
      </header>

      {/* Progress Indicator */}
      <div className="border-b border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-center gap-2">
            {/* Step 1 */}
            <div
              className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold transition-colors duration-200 text-sm ${
                step === 'role' || step === 'level' || step === 'templates' || step === 'questions' || step === 'mode'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-primary/20 text-primary'
              }`}
            >
              1
            </div>
            <div className={`h-1 w-10 transition-colors duration-200 ${step !== 'role' ? 'bg-primary' : 'bg-border'}`} />
            
            {/* Step 2 */}
            <div
              className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold transition-colors duration-200 text-sm ${
                step === 'level' || step === 'templates' || step === 'questions' || step === 'mode'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              2
            </div>
            <div className={`h-1 w-10 transition-colors duration-200 ${step !== 'role' && step !== 'level' ? 'bg-primary' : 'bg-border'}`} />

            {/* Step 3 */}
            <div
              className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold transition-colors duration-200 text-sm ${
                step === 'templates' || step === 'questions' || step === 'mode'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              3
            </div>
            <div className={`h-1 w-10 transition-colors duration-200 ${step === 'questions' || step === 'mode' ? 'bg-primary' : 'bg-border'}`} />

            {/* Step 4 */}
            <div
              className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold transition-colors duration-200 text-sm ${
                step === 'questions' || step === 'mode'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              4
            </div>
            <div className={`h-1 w-10 transition-colors duration-200 ${step === 'mode' ? 'bg-primary' : 'bg-border'}`} />

            {/* Step 5 */}
            <div
              className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold transition-colors duration-200 text-sm ${
                step === 'mode'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              5
            </div>
          </div>
          <div className="mt-4 text-center text-muted-foreground text-sm">
            Step {step === 'role' ? 1 : step === 'level' ? 2 : step === 'templates' ? 3 : step === 'questions' ? 4 : 5} of 5
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {step === 'role' && (
            <RoleSelector selectedRole={selectedRole} onSelect={setSelectedRole} />
          )}
          {step === 'level' && (
            <LevelSelector selectedLevel={selectedLevel} onSelect={setSelectedLevel} />
          )}
          {step === 'templates' && selectedRole && selectedLevel && (
            <TemplateSelector
              role={selectedRole}
              level={selectedLevel}
              selectedTemplateId={selectedTemplateId}
              onSelect={setSelectedTemplateId}
            />
          )}
          {step === 'questions' && selectedTemplateId && (
            <QuestionCustomizer
              templateId={selectedTemplateId}
              selectedQuestionIds={selectedQuestionIds}
              onChangeSelected={setSelectedQuestionIds}
            />
          )}
          {step === 'mode' && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-bold text-foreground">Interview Mode</h2>
                <p className="text-muted-foreground">Choose how you&apos;d like to conduct your interview</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mt-8">
                {/* Chat Mode */}
                <button
                  onClick={() => setSelectedMode('chat')}
                  className={`p-6 rounded-lg border-2 transition text-left cursor-pointer ${
                    selectedMode === 'chat'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50 bg-card hover:bg-card/85'
                  }`}
                >
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-card rounded-lg flex items-center justify-center">
                      <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <div className="text-center">
                      <h3 className="font-semibold text-foreground mb-1">Text Chat</h3>
                      <p className="text-sm text-muted-foreground">Conduct interview via text messages</p>
                    </div>
                  </div>
                </button>

                {/* Video Mode */}
                <button
                  onClick={() => setSelectedMode('video')}
                  className={`p-6 rounded-lg border-2 transition text-left cursor-pointer ${
                    selectedMode === 'video'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50 bg-card hover:bg-card/85'
                  }`}
                >
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-card rounded-lg flex items-center justify-center">
                      <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="text-center">
                      <h3 className="font-semibold text-foreground mb-1">Video Call</h3>
                      <p className="text-sm text-muted-foreground">Face-to-face video interview</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer with Actions */}
      <div className="border-t border-border bg-[#0a0e27]/95 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            className={step === 'role' ? 'invisible' : ''}
          >
            Back
          </Button>
          <Button
            onClick={handleNext}
            disabled={isNextDisabled}
            className="px-8"
          >
            {step === 'mode' ? 'Start Interview' : 'Continue'}
          </Button>
        </div>
      </div>
    </div>
  )
}
