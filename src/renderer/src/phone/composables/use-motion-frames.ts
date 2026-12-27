/**
 * Misst je Bild, wo Seite, Kopf und Eingabefeld liegen, solange die Tastatur auf- oder zugeht (remote-control/219): Nur
 * das Gerät zeigt, warum der Kopf springt. Es verändert nichts an der Seite außer einer Hilfsvariable.
 */
import { onScopeDispose } from 'vue'
import { MOTION_FIELDS, MOTION_FRAMES, type RemoteMotion } from '../../../../shared/remote/motion'
import { useDomEvent } from '../../composables/use-dom-event'
import { fromHomeScreen } from '../frame/status-bar'

/** So lange nach dem Tipper; die Tastatur braucht 250 bis 350 ms, Safari meldet manches später. */
const LASTS_MS = 1_200
const SAFE_TOP = '--measured-safe-top'

const rounded = (value: number): number => Math.round(value * 10) / 10

function look(area: VisualViewport, at: number): number[] {
  const root = document.documentElement
  const frame = document.querySelector('.remote')
  const head = document.querySelector('.view header') ?? document.querySelector('.remote header')
  const field = document.querySelector('.remote textarea')
  const [box, top, input] = [frame, head, field].map((element) => element?.getBoundingClientRect())
  const seen: Record<(typeof MOTION_FIELDS)[number], number> = {
    at,
    pageTop: area.pageTop,
    offsetTop: area.offsetTop,
    visibleHeight: area.height,
    innerHeight: window.innerHeight,
    scrollY: window.scrollY,
    safeTop: Number.parseFloat(getComputedStyle(root).getPropertyValue(SAFE_TOP)) || 0,
    frameBorder: frame ? Number.parseFloat(getComputedStyle(frame).borderTopWidth) || 0 : 0,
    frameTop: box?.top ?? 0,
    frameHeight: box?.height ?? 0,
    headTop: top?.top ?? 0,
    headHeight: top?.height ?? 0,
    fieldTop: input?.top ?? 0,
    fieldBottom: input?.bottom ?? 0
  }
  return MOTION_FIELDS.map((name) => rounded(seen[name]))
}

/** Hört zu, solange sein Scope lebt, und gibt jeden Ablauf weiter. */
export function useMotionFrames(taken: (motion: RemoteMotion) => void, area = window.visualViewport): void {
  if (!area) return
  const seen = area
  const { style } = document.documentElement
  style.setProperty(SAFE_TOP, 'env(safe-area-inset-top, 0px)')
  let running: { motion: RemoteMotion; from: number; next: number } | undefined

  function finish(): void {
    if (!running) return
    cancelAnimationFrame(running.next)
    const { motion } = running
    running = undefined
    if (motion.frames.length) taken(motion)
  }
  function begin(cause: RemoteMotion['cause']): void {
    finish()
    const motion: RemoteMotion = {
      cause,
      installed: fromHomeScreen(),
      still: matchMedia('(prefers-reduced-motion: reduce)').matches,
      width: rounded(seen.width),
      screen: window.screen.height,
      frames: [],
      reports: []
    }
    const from = performance.now()
    function step(): void {
      if (!running) return
      const at = performance.now() - from
      if (at > LASTS_MS || motion.frames.length >= MOTION_FRAMES) return finish()
      motion.frames.push(look(seen, at))
      running.next = requestAnimationFrame(step)
    }
    // Die erste Reihe zeigt den Stand vor dem ersten Bild.
    motion.frames.push(look(seen, 0))
    running = { motion, from, next: requestAnimationFrame(step) }
  }
  const note = (kind: RemoteMotion['reports'][number]['kind']) => (): void => {
    if (!running || running.motion.reports.length >= MOTION_FRAMES) return
    running.motion.reports.push({ at: rounded(performance.now() - running.from), kind })
  }
  const writes = ({ target }: Event): boolean => target instanceof HTMLElement && target.matches('textarea, input')
  const opens = (event: Event): void => void (writes(event) && begin('opens'))
  const closes = (event: Event): void => void (writes(event) && begin('closes'))
  const [resized, panned] = [note('resize'), note('pan')]
  // Vor allem anderen: So steht in der ersten Reihe noch die alte Lage.
  useDomEvent('document', 'focusin', opens, { capture: true })
  useDomEvent('document', 'focusout', closes, { capture: true })
  useDomEvent('window', 'scroll', note('scroll'))
  seen.addEventListener('resize', resized)
  seen.addEventListener('scroll', panned)
  onScopeDispose(() => {
    if (running) cancelAnimationFrame(running.next)
    running = undefined
    style.removeProperty(SAFE_TOP)
    seen.removeEventListener('resize', resized)
    seen.removeEventListener('scroll', panned)
  })
}
