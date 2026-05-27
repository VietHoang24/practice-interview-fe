# Backend Integration Guide for Video Calling

This guide explains how to integrate a WebSocket signaling server with the WebRTC video calling frontend.

## Overview

The current implementation provides the complete WebRTC frontend. To enable actual peer-to-peer video calls between user and AI interviewer, you need a signaling backend that:
1. Manages interview sessions
2. Exchanges SDP offers/answers
3. Relays ICE candidates
4. Optionally, runs an AI service for the interviewer

## Signaling Server Requirements

### Core Responsibilities

**1. Session Management**
```typescript
interface InterviewSession {
  sessionId: string
  userId: string
  role: string
  level: string
  startTime: Date
  status: 'active' | 'completed'
}
```

**2. Signaling Messages**
```typescript
// Client -> Server: Initial offer
interface OfferMessage {
  sessionId: string
  offer: RTCSessionDescriptionInit
}

// Server -> Client: Answer from AI
interface AnswerMessage {
  sessionId: string
  answer: RTCSessionDescriptionInit
}

// Bidirectional: ICE Candidates
interface IceCandidateMessage {
  sessionId: string
  candidate: RTCIceCandidateInit
}

// Server -> Client: Chat messages / AI responses
interface ChatMessage {
  sessionId: string
  role: 'user' | 'assistant'
  content: string
  metrics?: FeedbackMetrics
}
```

## Implementation Steps

### 1. Setup WebSocket Connection

**Frontend** (`app/interview/video/page.tsx`):
```typescript
import { useEffect } from 'react'

export default function VideoCallPage() {
  const socketRef = useRef<WebSocket | null>(null)
  
  useEffect(() => {
    // Connect to signaling server
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    socketRef.current = new WebSocket(
      `${protocol}//${window.location.host}/api/interview/signal`
    )
    
    socketRef.current.onopen = () => {
      console.log('[v0] WebSocket connected')
      // Send initial message with sessionId
      socketRef.current?.send(JSON.stringify({
        type: 'join',
        sessionId: session?.id,
        role: session?.role,
      }))
    }
    
    socketRef.current.onmessage = (event) => {
      const message = JSON.parse(event.data)
      handleSignalingMessage(message)
    }
    
    return () => {
      socketRef.current?.close()
    }
  }, [session?.id])
}
```

### 2. Handle Signaling Messages

**Frontend** (`app/interview/video/page.tsx`):
```typescript
const handleSignalingMessage = async (message: any) => {
  switch (message.type) {
    case 'answer':
      // Server sends answer to our offer
      await setRemoteDescription(message.answer)
      break
      
    case 'ice-candidate':
      // Server relays ICE candidate from AI
      await addIceCandidate(message.candidate)
      break
      
    case 'chat':
      // AI interviewer message
      addMessage({
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: message.content,
        timestamp: new Date(),
      })
      
      // Update metrics if provided
      if (message.metrics) {
        updateMetrics(message.metrics)
      }
      break
      
    case 'error':
      console.error('[v0] Signaling error:', message.error)
      break
  }
}
```

### 3. Send Offer to Server

**Frontend** (in `handlePermissionGranted`):
```typescript
const handlePermissionGranted = async () => {
  try {
    setIsInitializing(true)
    setShowPermissionScreen(false)

    const stream = await initializeMedia()
    initializePeerConnection()
    
    // Create and send offer
    const offer = await createOffer()
    
    socketRef.current?.send(JSON.stringify({
      type: 'offer',
      sessionId: session?.id,
      offer: offer,
    }))
    
    updateVideoCallState({
      isConnected: false,
      isMuted: false,
      isCameraOn: true,
      localStream: stream,
    })
  } catch (err) {
    // ...
  }
}
```

### 4. Relay ICE Candidates

**Frontend** (in `useWebRTC` hook):
```typescript
export function useWebRTC(options: UseWebRTCOptions = {}) {
  const socketRef = useRef<WebSocket | null>(null)
  
  const initializePeerConnection = useCallback(() => {
    const pc = createPeerConnection(
      (candidate) => {
        // Send ICE candidate to server
        socketRef.current?.send(JSON.stringify({
          type: 'ice-candidate',
          sessionId: session?.id,
          candidate: candidate.toJSON(),
        }))
        
        if (options.onIceCandidate) {
          options.onIceCandidate(candidate)
        }
      },
      // ... rest of setup
    )
  }, [options])
}
```

## Backend Implementation Example

**Using Node.js + Express + WebSocket**:

```typescript
// server.ts
import express from 'express'
import { WebSocketServer } from 'ws'
import { createServer } from 'http'
import { OpenAI } from 'openai'

const app = express()
const server = createServer(app)
const wss = new WebSocketServer({ server, path: '/api/interview/signal' })

interface InterviewSession {
  sessionId: string
  userId: string
  role: string
  userSocket: WebSocket
  aiConnection?: RTCPeerConnection
}

const sessions = new Map<string, InterviewSession>()
const openai = new OpenAI()

wss.on('connection', (ws) => {
  console.log('Client connected')
  
  let currentSessionId: string
  
  ws.on('message', async (data) => {
    const message = JSON.parse(data.toString())
    
    switch (message.type) {
      case 'join':
        currentSessionId = message.sessionId
        sessions.set(currentSessionId, {
          sessionId: currentSessionId,
          userId: message.userId || 'anonymous',
          role: message.role,
          userSocket: ws,
        })
        console.log(`[v0] Session ${currentSessionId} joined`)
        break
        
      case 'offer':
        // Handle user's WebRTC offer
        const session = sessions.get(currentSessionId)
        if (session) {
          // 1. Create AI's peer connection
          const peerConnection = new RTCPeerConnection({
            iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }],
          })
          
          // 2. Create answer
          await peerConnection.setRemoteDescription(
            new RTCSessionDescription(message.offer)
          )
          const answer = await peerConnection.createAnswer()
          await peerConnection.setLocalDescription(answer)
          
          // 3. Send answer back to user
          ws.send(JSON.stringify({
            type: 'answer',
            answer: answer,
          }))
          
          // 4. Setup track handlers
          peerConnection.ontrack = (event) => {
            console.log(`[v0] Received track: ${event.track.kind}`)
            // Stream to AI service
          }
          
          // 5. Handle ICE candidates
          peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
              ws.send(JSON.stringify({
                type: 'ice-candidate',
                candidate: event.candidate,
              }))
            }
          }
          
          session.aiConnection = peerConnection
        }
        break
        
      case 'ice-candidate':
        const s = sessions.get(currentSessionId)
        if (s?.aiConnection) {
          await s.aiConnection.addIceCandidate(
            new RTCIceCandidate(message.candidate)
          )
        }
        break
    }
  })
  
  ws.on('close', () => {
    sessions.delete(currentSessionId)
    console.log(`[v0] Session ${currentSessionId} closed`)
  })
})

server.listen(3001, () => {
  console.log('[v0] Signaling server running on port 3001')
})
```

## Integration with AI Service

For the AI interviewer, integrate with your AI service (OpenAI, Groq, etc.):

```typescript
// Receive user's audio/video
peerConnection.ontrack = async (event) => {
  if (event.track.kind === 'audio') {
    // Send audio to speech-to-text service
    const transcript = await transcribeAudio(event.track)
    
    // Send to AI
    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'user', content: transcript }
      ],
    })
    
    // Send response to user
    ws.send(JSON.stringify({
      type: 'chat',
      content: response.choices[0].message.content,
      metrics: calculateMetrics(transcript, response),
    }))
    
    // Convert response to speech and add to audio track
    const audioBuffer = await textToSpeech(response.choices[0].message.content)
    addAudioToTrack(peerConnection, audioBuffer)
  }
}
```

## Environment Variables

**Frontend** (`.env.local`):
```
NEXT_PUBLIC_SIGNALING_URL=ws://localhost:3001/api/interview/signal
```

**Backend** (`.env`):
```
OPENAI_API_KEY=your_key_here
DATABASE_URL=your_db_url
TURN_SERVER=turn:your-server.com
```

## Deployment Considerations

1. **HTTPS/WSS**: Use WSS (WebSocket Secure) in production
2. **CORS**: Configure proper CORS headers for signaling endpoints
3. **Rate Limiting**: Protect signaling endpoints from abuse
4. **TURN Servers**: Deploy or use commercial TURN services (Twilio, etc.)
5. **Scaling**: Use Redis for session management across multiple servers
6. **Monitoring**: Track connection quality metrics and errors

## Testing the Integration

```bash
# Test WebSocket connection
wscat -c ws://localhost:3001/api/interview/signal

# Verify signaling flow
# 1. Send join message
# 2. Receive confirmation
# 3. Send offer
# 4. Receive answer
# 5. Exchange ICE candidates
```

## Troubleshooting

**Connection Timeout**
- Check signaling server is running
- Verify WebSocket URL is correct
- Check CORS/firewall settings

**No Audio/Video**
- Ensure TURN server is configured
- Check media permissions
- Verify peer connection is established

**ICE Candidates Not Received**
- Check both sides are sending candidates
- Verify network allows P2P
- Consider TURN server for symmetric NAT

## References

- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
- [WebRTC Signaling](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Connectivity)
- [TURN/STUN Servers](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/NAT_traversal)
