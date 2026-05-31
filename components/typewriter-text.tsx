'use client'

import React, { useState, useEffect } from 'react'

interface TypewriterTextProps {
  text: string
  speed?: number
  className?: string
}

export function TypewriterText({ text, speed = 30, className = '' }: TypewriterTextProps) {
  const safeText = text || ''
  const [displayedText, setDisplayedText] = useState('')

  useEffect(() => {
    let currentIndex = 0
    setDisplayedText('')

    const interval = setInterval(() => {
      if (currentIndex < safeText.length) {
        setDisplayedText((prev) => prev + safeText.charAt(currentIndex))
        currentIndex++
      } else {
        clearInterval(interval)
      }
    }, speed)

    return () => clearInterval(interval)
  }, [safeText, speed])

  return (
    <span className={className}>
      {displayedText}
      {displayedText.length < safeText.length && (
        <span className="animate-pulse inline-block w-[2px] h-[1em] bg-current ml-1 align-middle" />
      )}
    </span>
  )
}
