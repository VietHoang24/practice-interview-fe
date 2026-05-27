'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'

interface VideoPermissionScreenProps {
  onPermissionGranted: () => void
  isLoading?: boolean
  error?: string | null
}

export function VideoPermissionScreen({
  onPermissionGranted,
  isLoading = false,
  error = null,
}: VideoPermissionScreenProps) {
  const [permissionStatus, setPermissionStatus] = useState<'pending' | 'checking' | 'granted' | 'denied'>('pending')
  const [lastError, setLastError] = useState<string | null>(null)

  useEffect(() => {
    checkPermissions()
  }, [])

  const handleRetry = () => {
    setPermissionStatus('pending')
    setLastError(null)
  }

  async function checkPermissions() {
    try {
      setPermissionStatus('checking')
      const result = await navigator.permissions.query({ name: 'camera' as PermissionName })
      const audioResult = await navigator.permissions.query({ name: 'microphone' as PermissionName })

      if (result.state === 'granted' && audioResult.state === 'granted') {
        setPermissionStatus('granted')
        onPermissionGranted()
      } else if (result.state === 'denied' || audioResult.state === 'denied') {
        setPermissionStatus('denied')
      } else {
        setPermissionStatus('pending')
      }
    } catch {
      // Permissions API might not be available, continue anyway
      setPermissionStatus('pending')
    }
  }

  const handleRequestPermission = async () => {
    setPermissionStatus('checking')
    setLastError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      })
      // Stop the preview stream after getting permission
      stream.getTracks().forEach(track => track.stop())
      setPermissionStatus('granted')
      onPermissionGranted()
    } catch (err) {
      let errorMessage = 'Permission denied'
      
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          errorMessage = 'You denied camera or microphone access. Please allow access in your browser settings and try again.'
        } else if (err.name === 'NotFoundError') {
          errorMessage = 'No camera or microphone found. Please check your device.'
        } else if (err.name === 'NotReadableError') {
          errorMessage = 'Camera or microphone is being used by another application. Please close other apps and try again.'
        } else if (err.name === 'SecurityError') {
          errorMessage = 'Your browser blocked access for security reasons. Ensure you\'re using HTTPS.'
        } else {
          errorMessage = err.message
        }
      }
      
      setLastError(errorMessage)
      setPermissionStatus('denied')
      console.error('[v0] Permission request error:', err)
    }
  }

  if (permissionStatus === 'granted') {
    return null
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="w-full max-w-md mx-auto px-4">
        <div className="space-y-6">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-card rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-accent"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-2 text-center">
            <h2 className="text-2xl font-bold text-foreground">Camera & Microphone Access</h2>
            <p className="text-muted-foreground">
              We need access to your camera and microphone to conduct the video interview.
            </p>
          </div>

          {/* Permission Status */}
          {permissionStatus === 'denied' && (lastError || error) && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg space-y-3">
              <p className="text-sm text-destructive font-medium">Permission Denied</p>
              <p className="text-sm text-destructive">
                {lastError || error}
              </p>
              <div className="space-y-2 text-xs text-destructive/80">
                <p className="font-medium">To fix this:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Click the camera/microphone icon in your address bar</li>
                  <li>Change permissions to "Allow"</li>
                  <li>Refresh the page or click "Try Again" below</li>
                </ul>
              </div>
            </div>
          )}

          {/* Requirements */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Required:</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-accent mt-1">✓</span>
                <span>Working camera</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-accent mt-1">✓</span>
                <span>Working microphone</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-accent mt-1">✓</span>
                <span>Stable internet connection</span>
              </li>
            </ul>
          </div>

          {/* Buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleRequestPermission}
              disabled={isLoading || permissionStatus === 'checking'}
              className="w-full"
              size="lg"
            >
              {isLoading || permissionStatus === 'checking' ? (
                <>
                  <span className="inline-block animate-spin mr-2">⏳</span>
                  Requesting Access...
                </>
              ) : (
                'Allow Camera & Microphone'
              )}
            </Button>
            
            {permissionStatus === 'denied' && (
              <Button
                onClick={handleRetry}
                variant="outline"
                className="w-full"
                size="lg"
              >
                Try Again
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
