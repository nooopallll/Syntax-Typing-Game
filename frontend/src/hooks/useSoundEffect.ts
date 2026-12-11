import { useCallback, useRef } from 'react'
import { useStore } from '../store/editor'

let sharedCtx: AudioContext | null = null

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!sharedCtx) {
    try {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!Ctor) return null
      sharedCtx = new Ctor()
    } catch {
      return null
    }
  }
  if (sharedCtx.state === 'suspended') void sharedCtx.resume()
  return sharedCtx
}

function noiseBurst(ctx: AudioContext, duration: number, gainValue: number) {
  const frames = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i++) {
    const t = i / frames
    data[i] = (Math.random() * 2 - 1) * (1 - t) ** 2
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 2400
  filter.Q.value = 0.9
  const gain = ctx.createGain()
  gain.gain.value = gainValue
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start()
}

function tone(
  ctx: AudioContext,
  freq: number,
  startAt: number,
  duration: number,
  gainValue: number,
  type: OscillatorType = 'sine',
) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, startAt)
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(gainValue, startAt + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start(startAt)
  osc.stop(startAt + duration + 0.02)
}

export function useSoundEffect() {
  const enabled = useStore((s) => s.settings.sound)
  const enabledRef = useRef(enabled)
  enabledRef.current = enabled

  const playKey = useCallback(() => {
    if (!enabledRef.current) return
    const ctx = context()
    if (!ctx) return
    const now = ctx.currentTime
    noiseBurst(ctx, 0.008, 0.16)
    tone(ctx, 1650 + Math.random() * 260, now, 0.028, 0.03, 'square')
  }, [])

  const playError = useCallback(() => {
    if (!enabledRef.current) return
    const ctx = context()
    if (!ctx) return
    tone(ctx, 168, ctx.currentTime, 0.11, 0.045, 'sine')
    tone(ctx, 96, ctx.currentTime + 0.02, 0.13, 0.035, 'sine')
  }, [])

  const playFinish = useCallback(() => {
    if (!enabledRef.current) return
    const ctx = context()
    if (!ctx) return
    const now = ctx.currentTime
    tone(ctx, 523.25, now, 0.12, 0.05, 'triangle')
    tone(ctx, 659.25, now + 0.1, 0.12, 0.045, 'triangle')
    tone(ctx, 783.99, now + 0.2, 0.24, 0.05, 'triangle')
  }, [])

  return { playKey, playError, playFinish }
}
