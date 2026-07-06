'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { RoleSelector } from '@/components/role-selector'
import { LevelSelector } from '@/components/level-selector'
import { TemplateSelector } from '@/components/template-selector'
import { QuestionCustomizer } from '@/components/question-customizer'
import { useInterview } from '@/contexts/interview-context'
import { LanguageSelector } from '@/components/language-selector'

export default function SetupPage() {
  const router = useRouter()
  const { createSession } = useInterview()
  const [step, setStep] = useState<'role' | 'level' | 'templates' | 'questions'>('role')
  const [selectedRole, setSelectedRole] = useState<string | null>(null)
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([])
  const [isStarting, setIsStarting] = useState(false)

  const handleNext = async () => {
    if (step === 'role' && selectedRole) {
      setStep('level')
    } else if (step === 'level' && selectedLevel) {
      setStep('templates')
    } else if (step === 'templates' && selectedTemplateId) {
      setStep('questions')
    } else if (step === 'questions' && selectedQuestionIds.length > 0) {
      setIsStarting(true)
      try {
        const session = await createSession(selectedRole!, selectedLevel!, 'video', selectedQuestionIds)
        if (session) {
          router.push('/interview/video')
        } else {
          alert('Failed to start interview. Please try again.')
        }
      } catch (err) {
        console.error(err)
      } finally {
        setIsStarting(false)
      }
    }
  }

  const handleBack = () => {
    if (step === 'questions') {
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
    (step === 'questions' && selectedQuestionIds.length === 0)

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-[#1a1f3a] flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-[#0a0e27]/90">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">AI</span>
            </div>
            <span className="font-bold text-xl">Interview</span>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSelector />
            <button
              onClick={() => router.push('/')}
              className="text-muted-foreground hover:text-foreground transition text-sm cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* Progress Indicator */}
      <div className="border-b border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-center gap-2">
            {/* Step 1 */}
            <div
              className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold transition-colors duration-200 text-sm ${
                step === 'role' || step === 'level' || step === 'templates' || step === 'questions'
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
                step === 'level' || step === 'templates' || step === 'questions'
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
                step === 'templates' || step === 'questions'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              3
            </div>
            <div className={`h-1 w-10 transition-colors duration-200 ${step === 'questions' ? 'bg-primary' : 'bg-border'}`} />

            {/* Step 4 */}
            <div
              className={`flex items-center justify-center w-8 h-8 rounded-full font-semibold transition-colors duration-200 text-sm ${
                step === 'questions'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              4
            </div>
          </div>
          <div className="mt-4 text-center text-muted-foreground text-sm">
            Step {step === 'role' ? 1 : step === 'level' ? 2 : step === 'templates' ? 3 : 4} of 4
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
            disabled={isNextDisabled || isStarting}
            className="px-8"
          >
            {isStarting ? 'Starting...' : step === 'questions' ? 'Start Interview' : 'Continue'}
          </Button>
        </div>
      </div>
    </div>
  )
}
