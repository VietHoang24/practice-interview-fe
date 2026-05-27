'use client'

import { useEffect, useState } from 'react'
import { Check, Edit2, Trash2, Plus, X, AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Question {
  id: string
  role: string
  level: string
  topic: string
  question: string
  difficulty: number
  orderIndex: number
}

interface QuestionCustomizerProps {
  templateId: string
  selectedQuestionIds: string[]
  onChangeSelected: (ids: string[]) => void
}

export function QuestionCustomizer({
  templateId,
  selectedQuestionIds,
  onChangeSelected,
}: QuestionCustomizerProps) {
  const [questions, setQuestions] = useState<Question[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Edit states
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [editTopic, setEditTopic] = useState('')
  const [editDifficulty, setEditDifficulty] = useState(2)

  // Add states
  const [isAdding, setIsAdding] = useState(false)
  const [newText, setNewText] = useState('')
  const [newTopic, setNewTopic] = useState('')
  const [newDifficulty, setNewDifficulty] = useState(2)

  const fetchQuestions = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews'
      const response = await fetch(`${baseUrl}/questions?templateId=${templateId}`)
      if (!response.ok) {
        throw new Error('Failed to fetch questions')
      }
      const data = await response.json()
      setQuestions(data)

      // By default, select all fetched questions
      onChangeSelected(data.map((q: Question) => q.id))
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Something went wrong while loading template questions.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchQuestions()
  }, [templateId])

  const toggleSelectQuestion = (id: string) => {
    if (selectedQuestionIds.includes(id)) {
      onChangeSelected(selectedQuestionIds.filter((qId) => qId !== id))
    } else {
      onChangeSelected([...selectedQuestionIds, id])
    }
  }

  const handleStartEdit = (q: Question) => {
    setEditingId(q.id)
    setEditText(q.question)
    setEditTopic(q.topic)
    setEditDifficulty(q.difficulty)
  }

  const handleCancelEdit = () => {
    setEditingId(null)
  }

  const handleSaveEdit = async (id: string) => {
    if (!editText.trim()) return

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews'
      const response = await fetch(`${baseUrl}/questions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: editText,
          topic: editTopic || 'general',
          difficulty: editDifficulty,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save question edit')
      }

      const updated = await response.json()
      setQuestions(questions.map((q) => (q.id === id ? updated : q)))
      setEditingId(null)
    } catch (err: any) {
      alert(err.message || 'Error updating question')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews'
      const response = await fetch(`${baseUrl}/questions/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete question')
      }

      setQuestions(questions.filter((q) => q.id !== id))
      onChangeSelected(selectedQuestionIds.filter((qId) => qId !== id))
    } catch (err: any) {
      alert(err.message || 'Error deleting question')
    }
  }

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newText.trim()) return

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/interviews'
      const response = await fetch(`${baseUrl}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'custom',
          level: 'custom',
          topic: newTopic || 'custom',
          question: newText,
          difficulty: newDifficulty,
          orderIndex: questions.length + 1,
          templateId,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to add custom question')
      }

      const added = await response.json()
      setQuestions([...questions, added])
      onChangeSelected([...selectedQuestionIds, added.id])
      setNewText('')
      setNewTopic('')
      setNewDifficulty(2)
      setIsAdding(false)
    } catch (err: any) {
      alert(err.message || 'Error adding question')
    }
  }

  const getDifficultyBadgeColor = (diff: number) => {
    switch (diff) {
      case 1:
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      case 2:
      case 3:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      default:
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20'
    }
  }

  const getDifficultyName = (diff: number) => {
    switch (diff) {
      case 1:
        return 'Easy'
      case 2:
      case 3:
        return 'Medium'
      default:
        return 'Hard'
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground text-sm">Loading template questions...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 bg-destructive/10 border border-destructive/20 rounded-xl p-6">
        <AlertTriangle className="w-10 h-10 text-destructive" />
        <h3 className="font-semibold text-lg text-foreground">Failed to Load Questions</h3>
        <p className="text-sm text-muted-foreground max-w-md">{error}</p>
        <Button onClick={fetchQuestions} variant="outline" size="sm">
          Retry Loading
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8 select-none">
      <div className="text-center space-y-3">
        <h2 className="text-3xl md:text-4xl font-bold">Customize Questions</h2>
        <p className="text-muted-foreground text-lg">
          Configure the interview session template. Select, add, edit, or delete questions.
        </p>
      </div>

      <div className="max-w-3xl mx-auto space-y-6">
        {/* Questions List */}
        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
          {questions.map((q) => {
            const isSelected = selectedQuestionIds.includes(q.id)
            const isEditing = editingId === q.id

            return (
              <div
                key={q.id}
                className={`p-4 rounded-xl border transition-all duration-200 flex items-start gap-4 ${
                  isSelected
                    ? 'border-primary bg-primary/5 shadow-md shadow-primary/5'
                    : 'border-border bg-card/40 hover:bg-card/60'
                }`}
              >
                {/* Select Checkbox */}
                <button
                  type="button"
                  onClick={() => toggleSelectQuestion(q.id)}
                  className={`w-5 h-5 rounded border mt-0.5 flex items-center justify-center transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'border-muted-foreground/40 hover:border-primary/80 bg-background/50'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>

                {/* Question Info / Edit Form */}
                <div className="flex-1 space-y-1">
                  {isEditing ? (
                    <div className="space-y-3 bg-card p-3 rounded-lg border border-border">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editTopic}
                          onChange={(e) => setEditTopic(e.target.value)}
                          placeholder="Topic (e.g. React)"
                          className="w-1/3 bg-background border border-border rounded px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                        />
                        <select
                          value={editDifficulty}
                          onChange={(e) => setEditDifficulty(Number(e.target.value))}
                          className="w-1/3 bg-background border border-border rounded px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                        >
                          <option value={1}>Easy</option>
                          <option value={2}>Medium</option>
                          <option value={4}>Hard</option>
                        </select>
                      </div>
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        placeholder="Type question content..."
                        className="w-full bg-background border border-border rounded p-2.5 text-sm text-foreground outline-none focus:border-primary resize-y min-h-[60px]"
                      />
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={() => handleSaveEdit(q.id)}>
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                          {q.topic}
                        </span>
                        <span
                          className={`text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full border ${getDifficultyBadgeColor(
                            q.difficulty
                          )}`}
                        >
                          {getDifficultyName(q.difficulty)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-foreground leading-relaxed pt-1">
                        {q.question}
                      </p>
                    </>
                  )}
                </div>

                {/* Actions */}
                {!isEditing && (
                  <div className="flex items-center gap-1.5 flex-shrink-0 self-center">
                    <button
                      onClick={() => handleStartEdit(q)}
                      className="p-2 text-muted-foreground hover:text-foreground hover:bg-card rounded-lg transition-colors cursor-pointer"
                      title="Edit question"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(q.id)}
                      className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer"
                      title="Delete question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Add Question Button / Inline Form */}
        <div className="border-t border-border/60 pt-6">
          {isAdding ? (
            <form
              onSubmit={handleAddQuestion}
              className="p-5 rounded-xl border border-border bg-card/60 space-y-4 animate-in fade-in slide-in-from-bottom-3"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-semibold text-sm text-foreground">Add Custom Question</h3>
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
                    Topic
                  </label>
                  <input
                    type="text"
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    placeholder="e.g. React, Docker, Linux"
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
                    Difficulty
                  </label>
                  <select
                    value={newDifficulty}
                    onChange={(e) => setNewDifficulty(Number(e.target.value))}
                    className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                  >
                    <option value={1}>Easy</option>
                    <option value={2}>Medium</option>
                    <option value={4}>Hard</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
                  Question Content
                </label>
                <textarea
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Type your question content here..."
                  className="w-full bg-background border border-border rounded-lg p-3 text-sm text-foreground outline-none focus:border-primary min-h-[70px] resize-y"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsAdding(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Add Question
                </Button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setIsAdding(true)}
              className="w-full py-4 border border-dashed border-border/80 hover:border-primary/60 hover:bg-card/40 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add Custom Question
            </button>
          )}
        </div>

        {/* Selected count info */}
        <div className="flex justify-between items-center text-xs text-muted-foreground">
          <div>
            Selected: <span className="font-semibold text-primary">{selectedQuestionIds.length}</span> / {questions.length} questions
          </div>
          {selectedQuestionIds.length === 0 && (
            <div className="text-rose-400 font-semibold flex items-center gap-1.5 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5" />
              You must select at least one question.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
