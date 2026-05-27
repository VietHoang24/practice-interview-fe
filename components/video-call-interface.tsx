'use client'

import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'

interface VideoCallInterfaceProps {
  localStream?: MediaStream | null
  remoteStream?: MediaStream | null
  isMuted: boolean
  isCameraOn: boolean
  connectionState: RTCPeerConnectionState
  onToggleMute: () => void
  onToggleCamera: () => void
  onEndCall: () => void
}

export function VideoCallInterface({
  localStream,
  remoteStream,
  isMuted,
  isCameraOn,
  connectionState,
  onToggleMute,
  onToggleCamera,
  onEndCall,
}: VideoCallInterfaceProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)

  // Stream local video
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  // Stream remote video
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream
    }
  }, [remoteStream])

  const isConnected = connectionState === 'connected'

  return (
    <div className="w-full h-screen bg-background flex flex-col">
      {/* Remote Video (Main) */}
      <div className="flex-1 relative bg-card overflow-hidden">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-card to-background">
            <div className="text-center space-y-4">
              <div className="w-24 h-24 mx-auto bg-muted rounded-full flex items-center justify-center">
                <svg
                  className="w-12 h-12 text-muted-foreground"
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
              <div>
                <p className="text-foreground font-medium">Waiting for interviewer...</p>
                <p className="text-muted-foreground text-sm mt-1">
                  {isConnected ? 'Connecting...' : 'Setting up connection...'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Local Video (PiP) */}
        <div className="absolute bottom-4 right-4 w-48 aspect-video min-w-[160px] max-w-[50vw] bg-card rounded-lg overflow-hidden shadow-lg border border-border resize rotate-180">
          {localStream ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover rotate-180"
            />
          ) : (
            <div className="w-full h-full bg-muted flex items-center justify-center rotate-180">
              <span className="text-muted-foreground text-xs">Camera Off</span>
            </div>
          )}
        </div>

        {/* Status Indicator */}
        <div className="absolute top-4 left-4">
          <div
            className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-2 ${
              isConnected
                ? 'bg-green-500/20 text-green-400'
                : connectionState === 'failed'
                  ? 'bg-red-500/20 text-red-400'
                  : 'bg-yellow-500/20 text-yellow-400'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected
                  ? 'bg-green-400'
                  : connectionState === 'failed'
                    ? 'bg-red-400'
                    : 'bg-yellow-400 animate-pulse'
              }`}
            />
            {isConnected
              ? 'Connected'
              : connectionState === 'connecting'
                ? 'Connecting...'
                : connectionState === 'failed'
                  ? 'Connection Failed'
                  : 'Initializing...'}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-card border-t border-border px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-4">
          {/* Mute Button */}
          <Button
            onClick={onToggleMute}
            variant={isMuted ? 'destructive' : 'secondary'}
            size="lg"
            className="w-14 h-14 rounded-full p-0 flex items-center justify-center"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? (
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M3 9v6a9 9 0 0018 0v-6m-9-9v3m4-3v3M9 3a3 3 0 00-3 3v6a7 7 0 1014 0V6a3 3 0 00-3-3h-8z" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14a2 2 0 100-4 2 2 0 000 4zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
              </svg>
            )}
          </Button>

          {/* Camera Button */}
          <Button
            onClick={onToggleCamera}
            variant={!isCameraOn ? 'destructive' : 'secondary'}
            size="lg"
            className="w-14 h-14 rounded-full p-0 flex items-center justify-center"
            title={isCameraOn ? 'Turn Off Camera' : 'Turn On Camera'}
          >
            {isCameraOn ? (
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17 10.5V7c0 .55-.45 1-1 1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17 10.5V7c0 .55-.45 1-1 1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4zm-11 6H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2z" />
              </svg>
            )}
          </Button>

          {/* End Call Button */}
          <Button
            onClick={onEndCall}
            variant="destructive"
            size="lg"
            className="w-14 h-14 rounded-full p-0 flex items-center justify-center"
            title="End Call"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M16.5 1h-9C6.12 1 5 2.12 5 3.5v17C5 21.88 6.12 23 7.5 23h9c1.38 0 2.5-1.12 2.5-2.5v-17C19 2.12 17.88 1 16.5 1zm-4 21c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  )
}
