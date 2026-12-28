/** Zwei Ansichten, die obere folgt dem Finger, wie in iOS (Probe zu remote-control/295). */
import { onMounted, ref, type Ref } from 'vue'

interface Frames {
  count: number
  slowest: number
  late: number
}

interface Pulled {
  id: number
  x: number
  y: number
  going: boolean
  last: { x: number; at: number }
  speed: number
}

/** Erst ab hier steht fest, wohin der Finger will. */
const DECIDES_PX = 8
/** Schneller als das gilt der Wisch, auch wenn er kurz war (Pixel je ms). */
const FAST = 0.5

/** `ms`: so lange dauert der ganze Weg; `share`: ab diesem Anteil der Breite gilt das Loslassen. */
export function useGlide(
  parts: () => { stage: HTMLElement; upper: HTMLElement; lower: HTMLElement; shade: HTMLElement } | undefined,
  { ms, share }: { ms: Readonly<Ref<number>>; share: Readonly<Ref<number>> }
) {
  /** Die obere Ansicht steht rechts draußen. */
  const away = ref(false)
  const frames = ref<Frames>()
  let finger: Pulled | undefined
  let at = 0
  let times: number[] = []
  let watching = false

  function place(x: number): void {
    const now = parts()
    if (!now) return
    at = x
    const part = x / now.stage.clientWidth
    now.upper.style.transform = `translate3d(${x}px, 0, 0)`
    now.lower.style.transform = `translate3d(${(part - 1) * 30}%, 0, 0)`
    now.shade.style.opacity = String((1 - part) * 0.35)
  }
  function watchFrames(): void {
    times = []
    if (watching) return
    watching = true
    requestAnimationFrame(function step(time) {
      times.push(time)
      if (watching) requestAnimationFrame(step)
    })
  }
  function endFrames(): void {
    watching = false
    const gaps = times.slice(1).map((time, index) => time - times[index]!)
    if (gaps.length)
      frames.value = {
        count: gaps.length,
        slowest: Math.round(Math.max(...gaps)),
        late: gaps.filter((gap) => gap > 20).length
      }
  }

  let run = 0
  /** Von der jetzigen Stelle ans Ziel; wer schnell losließ, ist früher da. */
  function glide(out: boolean, speed = 0): void {
    const now = parts()
    if (!now) return
    const own = ++run
    const [from, to] = [at, out ? now.stage.clientWidth : 0]
    const way = Math.abs(to - from)
    const whole = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms.value
    const lasts = Math.min(whole * Math.sqrt(way / now.stage.clientWidth), speed > 0 ? (way / speed) * 2 : Infinity)
    away.value = out
    if (!watching) watchFrames()
    const began = performance.now()
    requestAnimationFrame(function step() {
      if (own !== run) return
      const part = lasts > 0 ? Math.min((performance.now() - began) / lasts, 1) : 1
      place(from + (to - from) * (1 - (1 - part) ** 3))
      if (part < 1) requestAnimationFrame(step)
      else endFrames()
    })
  }

  function start(event: TouchEvent): void {
    const [touch] = event.touches
    finger = undefined
    if (!touch || event.touches.length > 1 || away.value) return
    finger = {
      id: touch.identifier,
      x: touch.clientX - at,
      y: touch.clientY,
      going: false,
      last: { x: touch.clientX, at: event.timeStamp },
      speed: 0
    }
  }
  function move(event: TouchEvent): void {
    const touch = [...event.touches].find(({ identifier }) => identifier === finger?.id)
    if (!finger || !touch || !event.cancelable) return
    const [dx, dy] = [touch.clientX - finger.x, touch.clientY - finger.y]
    if (!finger.going) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < DECIDES_PX) return
      if (dx < Math.abs(dy)) return void (finger = undefined)
      finger.going = true
      run++
      watchFrames()
    }
    event.preventDefault()
    const passed = event.timeStamp - finger.last.at
    if (passed > 0) finger.speed = (touch.clientX - finger.last.x) / passed
    finger.last = { x: touch.clientX, at: event.timeStamp }
    place(Math.max(0, dx))
  }
  function release(): void {
    const done = finger
    const width = parts()?.stage.clientWidth
    finger = undefined
    if (!done?.going || !width) return
    const out = done.speed > FAST || (done.speed > -FAST && at / width >= share.value)
    glide(out, Math.abs(done.speed))
  }
  onMounted(() => {
    place(0)
    // Vue meldet Berührungen passiv an, wenn der Browser es will; hier muss `preventDefault` gelten.
    parts()?.stage.addEventListener('touchmove', move, { passive: false })
  })
  return { away, frames, glide, start, release }
}
