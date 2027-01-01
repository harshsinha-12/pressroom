export type SoundKind = "click" | "select" | "toggle" | "play" | "success" | "error" | "settle"

const STORAGE_KEY = "pressroom-sound"

let audio: AudioContext | null = null
let enabled = true
const listeners = new Set<(on: boolean) => void>()

export function isSoundOn(): boolean {
    return enabled
}

export function loadSoundPreference(): void {
    if (typeof window === "undefined") return
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === "off") enabled = false
    if (stored === "on") enabled = true
    for (const listener of listeners) listener(enabled)
}

export function setSoundOn(on: boolean): void {
    enabled = on
    if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
    for (const listener of listeners) listener(on)
    if (on) playSound("toggle")
}

export function subscribeSound(listener: (on: boolean) => void): () => void {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

function context(): AudioContext | null {
    if (typeof window === "undefined") return null
    const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    if (!audio) audio = new Ctor()
    if (audio.state === "suspended") void audio.resume()
    return audio
}

export function playSound(kind: SoundKind = "click"): void {
    if (!enabled) return
    try {
        const ac = context()
        if (!ac) return
        const now = ac.currentTime
        if (kind === "success") {
            tone(ac, now, 620, 0.07, 0.045)
            tone(ac, now + 0.07, 860, 0.1, 0.05)
            return
        }
        if (kind === "error") {
            tone(ac, now, 240, 0.12, 0.05)
            return
        }
        if (kind === "settle") {
            tone(ac, now, 520, 0.08, 0.04)
            tone(ac, now + 0.09, 390, 0.12, 0.035)
            return
        }
        tick(ac, now, kind)
    } catch {
        // Browsers can block audio until a gesture, or the context can fail to start.
    }
}

function tick(ac: AudioContext, now: number, kind: SoundKind): void {
    const length = Math.floor(ac.sampleRate * 0.03)
    const buffer = ac.createBuffer(1, length, ac.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
        const fade = 1 - i / length
        data[i] = (Math.random() * 2 - 1) * fade * fade
    }
    const noise = ac.createBufferSource()
    noise.buffer = buffer
    const band = ac.createBiquadFilter()
    band.type = "bandpass"
    band.frequency.value = kind === "select" ? 1700 : kind === "play" ? 1400 : 2300
    band.Q.value = 0.85
    const noiseGain = ac.createGain()
    noiseGain.gain.value = kind === "play" ? 0.07 : 0.055
    noise.connect(band)
    band.connect(noiseGain)
    noiseGain.connect(ac.destination)
    noise.start(now)

    const osc = ac.createOscillator()
    osc.type = "sine"
    const start = kind === "select" ? 1180 : kind === "play" ? 760 : kind === "toggle" ? 1040 : 1480
    osc.frequency.setValueAtTime(start, now)
    osc.frequency.exponentialRampToValueAtTime(start * 0.42, now + 0.04)
    const gain = ac.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(kind === "play" ? 0.05 : 0.038, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now)
    osc.stop(now + 0.055)
}

function tone(ac: AudioContext, now: number, frequency: number, duration: number, peak: number): void {
    const osc = ac.createOscillator()
    osc.type = "sine"
    osc.frequency.setValueAtTime(frequency, now)
    const gain = ac.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now)
    osc.stop(now + duration + 0.02)
}
