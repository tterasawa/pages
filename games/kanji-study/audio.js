let ctx
function start() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
}
function note(frequency, delay, duration, volume) {
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    g = ctx.createGain()
  o.frequency.value = frequency
  o.connect(g).connect(ctx.destination)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(volume, t + 0.018)
  g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
  o.start(t)
  o.stop(t + duration)
}
export function fx(sound = 'tap') {
  if (!window.AudioContext) return
  start()
  const notes = {
    tap: [720],
    good: [523, 659, 784, 1047],
    clear: [392, 523, 659, 784, 1047, 1318, 1568],
    miss: [392, 330],
  }
  notes[sound].forEach((f, i) => note(f, i * 0.09, sound === 'tap' ? 0.09 : 0.5, 0.065))
}
// A shared gain keeps both sides of the crossfade quiet during narration.
const tracks = new Map()
let bus,
  current,
  wanted,
  enabled = false

function duck(speaking) {
  if (!bus) return
  bus.gain.setTargetAtTime(speaking ? 0.055 : 0.21, ctx.currentTime, speaking ? 0.025 : 0.22)
}

function fadeOut(seconds) {
  if (!current) return
  const { source, gain } = current
  const now = ctx.currentTime
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(gain.value, now)
  gain.linearRampToValueAtTime(0, now + seconds)
  source.stop(now + seconds)
  current = undefined
}

export async function music(on = enabled) {
  enabled = on
  const name = document.body.dataset.music || 'home'
  if (!on || document.hidden || !window.AudioContext) {
    wanted = undefined
    fadeOut(0.04)
    if (bus) {
      bus.gain.cancelScheduledValues(ctx.currentTime)
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.01)
    }
    return
  }
  start()
  if (wanted === name) return
  wanted = name
  if (current?.name === name) return
  if (!bus) {
    bus = ctx.createGain()
    bus.gain.value = 0
    bus.connect(ctx.destination)
  }
  duck(!!speaker)
  try {
    if (!tracks.has(name)) {
      tracks.set(
        name,
        fetch('./music/' + name + '.mp3').then(async (r) => {
          if (!r.ok) throw Error('Missing BGM: ' + name)
          return ctx.decodeAudioData(await r.arrayBuffer())
        }),
      )
    }
    const buffer = await tracks.get(name)
    if (wanted !== name || current?.name === name) return
    fadeOut(0.55)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const volume = ctx.createGain()
    source.connect(volume).connect(bus)
    const gain = volume.gain
    gain.setValueAtTime(0, ctx.currentTime)
    gain.linearRampToValueAtTime(1, ctx.currentTime + 0.55)
    source.start()
    current = { name, source, gain }
  } catch (err) {
    tracks.delete(name)
    if (wanted === name) {
      wanted = undefined
      fadeOut(0.3)
    }
    console.warn('BGM', err)
  }
}
document.addEventListener('visibilitychange', () => music())
let speaker,
  speechStart,
  praising = false,
  pendingReading,
  turn = 0
const banks = new Map()

export function isSpeaking() {
  return !!speaker
}

// Sample just the current voice clip. The music and UI effects never move Yuki's mouth.
export function voiceLevel() {
  if (!speaker || ctx.state !== 'running') return 0
  const { buffer } = speaker
  const samples = buffer.getChannelData(0)
  const first = Math.max(0, Math.round((ctx.currentTime - speechStart - 0.025) * buffer.sampleRate))
  const last = Math.min(first + Math.round(buffer.sampleRate * 0.06), samples.length)
  if (first >= last) return 0
  let energy = 0
  for (let i = first; i < last; i++) energy += samples[i] ** 2
  return Math.min(1, Math.sqrt(energy / (last - first)) * 5)
}

export function silence() {
  ++turn
  praising = false
  pendingReading = undefined
  speaker?.stop()
  speaker = undefined
  duck(false)
  window.speechSynthesis?.cancel()
}

// Unlock audio on the tap, before awaiting the bank. A later tap wins over a slow load.
export async function speak(text, onError, guide, { praise = false, afterPraise = false } = {}) {
  // Include loading and decoding in the protected interval, even for an immediate Next tap.
  if (afterPraise && praising) {
    pendingReading = () => speak(text, onError, guide)
    return
  }
  silence()
  praising = praise
  const ticket = turn
  function finish() {
    if (ticket !== turn) return
    speaker = undefined
    duck(false)
    praising = false
    const next = pendingReading
    pendingReading = undefined
    next?.()
  }
  const bank = guide ? 'guide' : 'words' + (text.codePointAt(0) % 8)
  try {
    start()
    if (!banks.has(bank)) {
      banks.set(
        bank,
        fetch('./voices/' + bank + '.json').then((r) => {
          if (!r.ok) throw Error('Missing audio')
          return r.json()
        }),
      )
    }
    const clips = await banks.get(bank)
    if (ticket !== turn) return
    const bytes = Uint8Array.from(atob(clips[guide || text]), (ch) => ch.charCodeAt(0))
    const buffer = await ctx.decodeAudioData(bytes.buffer)
    if (ticket !== turn) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.onended = finish
    speechStart = ctx.currentTime
    source.start(speechStart)
    speaker = source
    document.dispatchEvent(new Event('yuki-voice'))
    duck(true)
    return
  } catch {
    banks.delete(bank)
    if (ticket !== turn) return
  }
  // Keep the prompt accessible if the browser cannot decode or load its clip.
  if (!window.speechSynthesis) {
    onError()
    return finish()
  }
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  u.rate = 0.87
  u.onstart = () => {
    if (ticket === turn) duck(true)
  }
  u.onend = finish
  u.onerror = (e) => {
    if (ticket !== turn) return
    if (!['canceled', 'interrupted'].includes(e.error)) onError()
    finish()
  }
  try {
    speechSynthesis.speak(u)
  } catch {
    onError()
    finish()
  }
}
