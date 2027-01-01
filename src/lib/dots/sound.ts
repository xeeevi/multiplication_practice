let audio: AudioContext | null = null

/** Browsers only allow sound after a tap, so call this from a pointer event. */
export function unlockSound(): void {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}

function tone(freq: number, delay = 0, length = 0.18): void {
  if (!audio) return
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  const t = audio.currentTime + delay
  osc.type = 'triangle'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

export const sounds = {
  done: (color: number) => tone([523, 587, 659, 698, 784, 880, 988][color]),
  cut: () => tone(220, 0, 0.12),
  blocked: () => tone(150, 0, 0.15),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3)),
}
