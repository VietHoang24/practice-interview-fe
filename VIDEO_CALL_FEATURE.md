# Video Call Feature Implementation

## Overview

The Interview AI app now includes WebRTC-based video calling capabilities. Users can choose between text chat or video call modes during the setup phase for a more realistic interview experience.

## Architecture

### State Management
The interview context has been extended to track video call state:
- `mode`: Interview mode (`'chat'` or `'video'`)
- `videoCallState`: Contains connection state, mute/camera toggles, and media streams

### WebRTC Implementation
- **No external dependencies**: Uses native WebRTC API (`RTCPeerConnection`, `getUserMedia`)
- **STUN servers**: Public Google STUN servers for NAT traversal
- **Signaling**: Ready for WebSocket integration with backend for SDP offer/answer/ICE candidates

## File Structure

### New Files
```
lib/webrtc.ts                           # WebRTC utilities and helper functions
hooks/use-webrtc.ts                     # Custom React hook for WebRTC
components/video-permission-screen.tsx  # Permission request UI
components/video-call-interface.tsx     # Video call UI with controls
app/interview/video/page.tsx            # Main video call page
app/interview/video/layout.tsx          # Video page layout
```

### Modified Files
```
contexts/interview-context.tsx          # Extended with video state and updateVideoCallState method
app/interview/setup/page.tsx            # Added mode selection (step 3)
```

## Features

### Video Call Interface
- **Dual Video Display**: Remote stream (main) + local stream (picture-in-picture)
- **Connection Status Indicator**: Shows real-time connection state (Initializing, Connecting, Connected, Failed)
- **Control Buttons**:
  - Mute/Unmute Audio
  - Turn Camera On/Off
  - End Call
- **Camera/Microphone Permission**: Permission request screen before starting video

### Setup Flow
Users now go through 3 steps:
1. **Role Selection**: Choose job role (Frontend, Backend, Full Stack, DevOps, Data Science, Mobile)
2. **Level Selection**: Choose experience level (Junior, Mid, Senior)
3. **Mode Selection**: Choose interview mode (Text Chat or Video Call)

### WebRTC Implementation
- **getUserMedia**: Captures audio and video with echo cancellation and noise suppression enabled
- **RTCPeerConnection**: Manages peer-to-peer connection
- **ICE Candidates**: Handles network candidates for connectivity
- **Track Management**: Adds local stream, receives remote stream

## Usage

### Starting a Video Call
```typescript
// From the setup page, user selects video mode
// createSession is called with mode='video'
createSession('Frontend Engineer', 'Mid', 'video')
// Navigates to /interview/video
```

### Handling Permissions
```typescript
const { initializeMedia } = useWebRTC()
// Permission screen appears first
// User grants camera/microphone access
// Media stream is initialized
```

### Toggling Audio/Video
```typescript
const { toggleAudio, toggleVideo } = useWebRTC()

// Toggle microphone
toggleAudio() // Sets isMuted state

// Toggle camera
toggleVideo() // Sets isCameraOn state
```

### Ending Call
```typescript
const { endCall } = useWebRTC()

// Closes peer connection and stops all tracks
endCall()
```

## Backend Integration (Future)

The foundation is ready for backend integration:

### WebSocket Signaling Flow
```
Client 1                Backend              Client 2
   |                      |                     |
   |-- Create Offer ----->|                     |
   |                      |-- Send Offer ------>|
   |                      |<-- Send Answer -----|
   |<---- Answer ---------|                     |
   |                      |                     |
   |-- ICE Candidate ---->|-- ICE Candidate --->|
   |                      |                     |
   |========== WebRTC P2P Connection ==========|
```

### Required Backend Implementation
1. **Session Management**: Track active interview sessions
2. **Signaling Server**: Handle SDP offer/answer and ICE candidates via WebSocket
3. **TURN Server (optional)**: For users behind symmetric NAT

### Frontend Integration
In `app/interview/video/page.tsx`, add:
```typescript
// Send offer to backend
const offer = await createOffer()
await fetch('/api/interview/signal', {
  method: 'POST',
  body: JSON.stringify({ sessionId: session.id, offer })
})

// Listen for answer from backend via WebSocket
socket.on('answer', async (answer) => {
  await setRemoteDescription(answer)
})

// Send ICE candidates
onIceCandidate: (candidate) => {
  socket.emit('ice-candidate', { sessionId: session.id, candidate })
}
```

## Permissions Required

The video call feature requires:
- **Camera Access**: `navigator.mediaDevices.getUserMedia({ video: true })`
- **Microphone Access**: `navigator.mediaDevices.getUserMedia({ audio: true })`

Users will see a browser permission dialog. The app handles both granted and denied states gracefully.

## Browser Support

WebRTC is supported in all modern browsers:
- Chrome 23+
- Firefox 22+
- Safari 14.1+ (macOS), 15+ (iOS)
- Edge 79+

## Configuration

### STUN Servers
Edit `lib/webrtc.ts` to add TURN servers for production:
```typescript
export const rtcConfig: RTCConfiguration = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302'] },
    // Add TURN server for NAT traversal
    {
      urls: ['turn:your-turn-server.com:3478'],
      username: 'user',
      credential: 'pass'
    }
  ],
}
```

### Media Constraints
Customize audio/video constraints in `lib/webrtc.ts` `getUserMedia()`:
```typescript
const constraints = {
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    // Add: facingMode, frameRate, etc.
  },
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  }
}
```

## Error Handling

The implementation handles common errors:
- **NotAllowedError**: User denied camera/microphone permissions
- **NotFoundError**: No camera/microphone device found
- **Connection errors**: Gracefully handled with status indicator

## Testing

### Manual Testing
1. Navigate to `/interview/setup`
2. Select a role and level
3. On mode selection screen, click "Video Call"
4. Grant camera/microphone permissions
5. See permission screen → video interface
6. Test mute, camera toggle, end call buttons

### Note
The current implementation provides the frontend UI and local media streaming. Backend integration with signaling server needed for full peer-to-peer communication.

## Future Enhancements

- Screen sharing for code interviews
- Recording sessions
- Real-time transcription
- AI avatar for interviewer representation
- Bandwidth optimization
- Multi-party video support

## Troubleshooting

**Permission Denied**
- Check browser permissions in Settings
- Try in incognito mode (some extensions block media)
- Ensure HTTPS for production

**No Video Stream**
- Verify camera is not in use by another application
- Check device permissions at OS level
- Test with different camera if available

**Connection Issues**
- Check internet connectivity
- Try different STUN server
- Check browser console for detailed errors

## References

- [WebRTC MDN Documentation](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [getUserMedia API](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
- [RTCPeerConnection](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection)
