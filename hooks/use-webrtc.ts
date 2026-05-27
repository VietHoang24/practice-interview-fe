import { useEffect, useRef, useState, useCallback } from 'react'
import {
  getUserMedia,
  getAvailableDevices,
  stopMediaStream,
  toggleAudioTrack,
  toggleVideoTrack,
  createPeerConnection,
  addStreamToPeerConnection,
  createOffer,
  createAnswer,
  setRemoteDescription,
  addIceCandidate,
  closePeerConnection,
} from '@/lib/webrtc'

export interface UseWebRTCOptions {
  onRemoteStream?: (stream: MediaStream) => void
  onIceCandidate?: (candidate: RTCIceCandidate) => void
  onConnectionStateChange?: (state: RTCPeerConnectionState) => void
}

export function useWebRTC(options: UseWebRTCOptions = {}) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [isCameraOn, setIsCameraOn] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new')

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)

  // Initialize media stream
  const initializeMedia = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const stream = await getUserMedia()
      localStreamRef.current = stream
      setLocalStream(stream)
      return stream
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to initialize media'
      setError(errorMsg)
      console.error('[v0] Media initialization error:', err)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Create peer connection
  const initializePeerConnection = useCallback(() => {
    if (!localStreamRef.current) {
      setError('Local stream not initialized')
      return null
    }

    const pc = createPeerConnection(
      (candidate) => {
        if (options.onIceCandidate) {
          options.onIceCandidate(candidate)
        }
      },
      (event) => {
        const stream = event.streams[0]
        if (stream) {
          setRemoteStream(stream)
          if (options.onRemoteStream) {
            options.onRemoteStream(stream)
          }
        }
      }
    )

    // Monitor connection state
    pc.onconnectionstatechange = () => {
      setConnectionState(pc.connectionState)
      if (options.onConnectionStateChange) {
        options.onConnectionStateChange(pc.connectionState)
      }
    }

    addStreamToPeerConnection(pc, localStreamRef.current)
    peerConnectionRef.current = pc
    return pc
  }, [options])

  // Create offer
  const createOffer_ = useCallback(async () => {
    const pc = peerConnectionRef.current
    if (!pc) {
      setError('Peer connection not initialized')
      return null
    }
    try {
      return await createOffer(pc)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to create offer'
      setError(errorMsg)
      console.error('[v0] Create offer error:', err)
      return null
    }
  }, [])

  // Create answer
  const createAnswer_ = useCallback(async () => {
    const pc = peerConnectionRef.current
    if (!pc) {
      setError('Peer connection not initialized')
      return null
    }
    try {
      return await createAnswer(pc)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to create answer'
      setError(errorMsg)
      console.error('[v0] Create answer error:', err)
      return null
    }
  }, [])

  // Set remote description
  const setRemoteDesc = useCallback(async (description: RTCSessionDescriptionInit) => {
    const pc = peerConnectionRef.current
    if (!pc) {
      setError('Peer connection not initialized')
      return false
    }
    try {
      await setRemoteDescription(pc, description)
      return true
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to set remote description'
      setError(errorMsg)
      console.error('[v0] Set remote description error:', err)
      return false
    }
  }, [])

  // Add ICE candidate
  const addCandidate = useCallback(async (candidate: RTCIceCandidateInit) => {
    const pc = peerConnectionRef.current
    if (!pc) {
      setError('Peer connection not initialized')
      return false
    }
    try {
      await addIceCandidate(pc, candidate)
      return true
    } catch (err) {
      console.error('[v0] Add ICE candidate error:', err)
      return false
    }
  }, [])

  // Toggle audio
  const toggleAudio = useCallback(() => {
    if (localStreamRef.current) {
      const newMutedState = !isMuted
      toggleAudioTrack(localStreamRef.current, !newMutedState)
      setIsMuted(newMutedState)
    }
  }, [isMuted])

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const newCameraState = !isCameraOn
      toggleVideoTrack(localStreamRef.current, newCameraState)
      setIsCameraOn(newCameraState)
    }
  }, [isCameraOn])

  // End call
  const endCall = useCallback(() => {
    if (peerConnectionRef.current) {
      closePeerConnection(peerConnectionRef.current)
      peerConnectionRef.current = null
    }
    if (localStreamRef.current) {
      stopMediaStream(localStreamRef.current)
      localStreamRef.current = null
      setLocalStream(null)
    }
    if (remoteStream) {
      stopMediaStream(remoteStream)
      setRemoteStream(null)
    }
    setConnectionState('closed')
  }, [remoteStream])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      endCall()
    }
  }, [endCall])

  return {
    localStream,
    remoteStream,
    isMuted,
    isCameraOn,
    isLoading,
    error,
    connectionState,
    initializeMedia,
    initializePeerConnection,
    createOffer: createOffer_,
    createAnswer: createAnswer_,
    setRemoteDescription: setRemoteDesc,
    addIceCandidate: addCandidate,
    toggleAudio,
    toggleVideo,
    endCall,
  }
}
