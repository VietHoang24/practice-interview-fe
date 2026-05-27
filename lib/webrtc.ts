'use client'

// WebRTC configuration with public STUN servers
export const rtcConfig: RTCConfiguration = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302'] },
    { urls: ['stun:stun1.l.google.com:19302'] },
    { urls: ['stun:stun2.l.google.com:19302'] },
    { urls: ['stun:stun3.l.google.com:19302'] },
  ],
}

// Get user media with error handling
export async function getUserMedia(
  constraints: MediaStreamConstraints = {
    video: { width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  }
): Promise<MediaStream> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints)
    return stream
  } catch (error) {
    if (error instanceof DOMException) {
      if (error.name === 'NotAllowedError') {
        throw new Error('Camera/microphone permission denied')
      } else if (error.name === 'NotFoundError') {
        throw new Error('No camera/microphone device found')
      }
    }
    throw new Error('Failed to get media devices')
  }
}

// Enumerate available devices
export async function getAvailableDevices() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    const videoDevices = devices.filter((device) => device.kind === 'videoinput')
    const audioDevices = devices.filter((device) => device.kind === 'audioinput')
    return { videoDevices, audioDevices }
  } catch (error) {
    console.error('Failed to enumerate devices:', error)
    return { videoDevices: [], audioDevices: [] }
  }
}

// Stop all tracks in a stream
export function stopMediaStream(stream: MediaStream) {
  stream.getTracks().forEach((track) => {
    track.stop()
  })
}

// Toggle audio/video tracks
export function toggleAudioTrack(stream: MediaStream, enabled: boolean) {
  stream.getAudioTracks().forEach((track) => {
    track.enabled = enabled
  })
}

export function toggleVideoTrack(stream: MediaStream, enabled: boolean) {
  stream.getVideoTracks().forEach((track) => {
    track.enabled = enabled
  })
}

// Create RTCPeerConnection
export function createPeerConnection(
  onIceCandidate?: (candidate: RTCIceCandidate) => void,
  onTrack?: (event: RTCTrackEvent) => void
): RTCPeerConnection {
  const peerConnection = new RTCPeerConnection(rtcConfig)

  if (onIceCandidate) {
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        onIceCandidate(event.candidate)
      }
    }
  }

  if (onTrack) {
    peerConnection.ontrack = onTrack
  }

  peerConnection.onconnectionstatechange = () => {
    console.log('[v0] Connection state:', peerConnection.connectionState)
  }

  return peerConnection
}

// Add local stream to peer connection
export function addStreamToPeerConnection(
  peerConnection: RTCPeerConnection,
  stream: MediaStream
) {
  stream.getTracks().forEach((track) => {
    peerConnection.addTrack(track, stream)
  })
}

// Create offer
export async function createOffer(
  peerConnection: RTCPeerConnection
): Promise<RTCSessionDescriptionInit> {
  const offer = await peerConnection.createOffer({
    offerToReceiveAudio: true,
    offerToReceiveVideo: true,
  })
  await peerConnection.setLocalDescription(offer)
  return offer
}

// Create answer
export async function createAnswer(
  peerConnection: RTCPeerConnection
): Promise<RTCSessionDescriptionInit> {
  const answer = await peerConnection.createAnswer()
  await peerConnection.setLocalDescription(answer)
  return answer
}

// Set remote description
export async function setRemoteDescription(
  peerConnection: RTCPeerConnection,
  description: RTCSessionDescriptionInit
) {
  await peerConnection.setRemoteDescription(new RTCSessionDescription(description))
}

// Add ICE candidate
export async function addIceCandidate(
  peerConnection: RTCPeerConnection,
  candidate: RTCIceCandidateInit
) {
  try {
    await peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
  } catch (error) {
    console.error('[v0] Error adding ICE candidate:', error)
  }
}

// Close connection
export function closePeerConnection(peerConnection: RTCPeerConnection) {
  peerConnection.close()
}
