'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

// Extends Window to include SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

interface SpeechRecognitionOptions {
  onFinalResult?: (text: string) => void
}

export function useSpeechRecognition(options?: SpeechRecognitionOptions) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [language, setLanguage] = useState<'en-US' | 'vi-VN'>('en-US')
  const [error, setError] = useState<string | null>(null)
  
  const recognitionRef = useRef<any>(null)
  const onFinalResultRef = useRef(options?.onFinalResult)

  useEffect(() => {
    onFinalResultRef.current = options?.onFinalResult
  }, [options?.onFinalResult])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = language

        recognition.onresult = (event: any) => {
          let currentTranscript = ''
          let currentInterim = ''

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i]
            if (result.isFinal) {
              currentTranscript += result[0].transcript
            } else {
              currentInterim += result[0].transcript
            }
          }

          if (currentTranscript) {
            if (onFinalResultRef.current) {
              onFinalResultRef.current(currentTranscript.trim())
            } else {
              setTranscript((prev) => (prev ? prev + ' ' + currentTranscript : currentTranscript))
            }
          }
          setInterimTranscript(currentInterim)
        }

        recognition.onerror = (event: any) => {
          if (event.error === 'no-speech') {
            console.warn('Speech recognition: no speech detected')
          } else {
            console.error('Speech recognition error', event.error)
          }
          setError(event.error)
          setIsListening(false)
        }

        recognition.onend = () => {
          setIsListening(false)
        }

        recognitionRef.current = recognition
      } else {
        setError('Browser does not support Speech Recognition')
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [language])

  const startListening = useCallback(() => {
    setError(null)
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start()
        setIsListening(true)
      } catch (err: any) {
        // If already started, it throws an error. Safe to ignore.
        console.warn('Speech recognition already started:', err)
      }
    }
  }, [])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }, [])

  const resetTranscript = useCallback(() => {
    setTranscript('')
    setInterimTranscript('')
  }, [])

  return {
    isListening,
    transcript,
    interimTranscript,
    language,
    setLanguage,
    error,
    startListening,
    stopListening,
    resetTranscript,
  }
}
