import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { createCanvas } from '@/lib/canvas'

export type CameraStatus = 'idle' | 'requesting' | 'ready' | 'denied' | 'unavailable' | 'error'

export type CameraErrorCode = 'denied' | 'unavailable' | 'busy' | 'unsupported' | 'unknown'

interface UseCameraResult {
  videoRef: RefObject<HTMLVideoElement | null>
  status: CameraStatus
  errorCode: CameraErrorCode | null
  devices: MediaDeviceInfo[]
  deviceId: string | null
  selectDevice: (deviceId: string | null) => void
  mirror: boolean
  toggleMirror: () => void
  retry: () => void
  capture: () => Promise<File | null>
  stop: () => void
}

function describeCameraError(error: unknown): {
  status: CameraStatus
  code: CameraErrorCode
} {
  const name = error instanceof DOMException ? error.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return { status: 'denied', code: 'denied' }
    case 'NotFoundError':
    case 'OverconstrainedError':
      return { status: 'unavailable', code: 'unavailable' }
    case 'NotReadableError':
      return { status: 'error', code: 'busy' }
    default:
      return { status: 'error', code: 'unknown' }
  }
}

export function useCamera(active: boolean): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [status, setStatus] = useState<CameraStatus>('idle')
  const [errorCode, setErrorCode] = useState<CameraErrorCode | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [deviceId, setDeviceId] = useState<string | null>(null)
  const [mirror, setMirror] = useState(true)
  const [attempt, setAttempt] = useState(0)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const toggleMirror = useCallback(() => setMirror((value) => !value), [])

  useEffect(() => {
    if (!active) {
      return
    }

    let cancelled = false
    setStatus('requesting')
    setErrorCode(null)

    async function start(): Promise<void> {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('unavailable')
        setErrorCode('unsupported')
        return
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: deviceId
            ? { deviceId: { exact: deviceId } }
            : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        })

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        streamRef.current = stream
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => undefined)
        }

        const allDevices = await navigator.mediaDevices.enumerateDevices()
        if (!cancelled) {
          setDevices(allDevices.filter((device) => device.kind === 'videoinput'))
          setStatus('ready')
        }
      } catch (error) {
        if (cancelled) {
          return
        }
        const described = describeCameraError(error)
        setStatus(described.status)
        setErrorCode(described.code)
      }
    }

    void start()

    return () => {
      cancelled = true
      stop()
    }
  }, [active, attempt, deviceId, stop])

  const capture = useCallback(async (): Promise<File | null> => {
    const video = videoRef.current
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      return null
    }

    const canvas = createCanvas(video.videoWidth, video.videoHeight)
    const context = canvas.getContext('2d')
    if (!context) {
      return null
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    if (mirror) {
      const flipped = createCanvas(canvas.width, canvas.height)
      const flippedContext = flipped.getContext('2d')
      if (flippedContext) {
        flippedContext.translate(canvas.width, 0)
        flippedContext.scale(-1, 1)
        flippedContext.drawImage(canvas, 0, 0)
        const blob = await new Promise<Blob | null>((resolve) => {
          flipped.toBlob(resolve, 'image/png')
        })
        if (!blob) {
          return null
        }
        return new File([blob], `camera-${Date.now()}.png`, { type: 'image/png' })
      }
    }
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png')
    })
    if (!blob) {
      return null
    }

    return new File([blob], `camera-${Date.now()}.png`, { type: 'image/png' })
  }, [mirror])

  return {
    videoRef,
    status,
    errorCode,
    devices,
    deviceId,
    selectDevice: (id) => setDeviceId(id),
    mirror,
    toggleMirror,
    retry: () => setAttempt((value) => value + 1),
    capture,
    stop
  }
}
