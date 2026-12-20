/**
 * Die Prüfschritte im Prüftab (design-studio/20, Konzept §8): Ausschnitt,
 * Erwartung und Aufnahme („Nur beobachten“), Route derselben Herkunft und Klick
 * („Lesen und testen“). Freigabe und Umfang hat das Gateway schon geprüft;
 * direkt vor jeder Eingabe in die Seite fragt `allowed()` noch einmal, damit ein
 * Widerruf während des Schritts greift. App-geprüfte Aussagen tragen einen Beleg
 * mit Herkunft, Zeit und Viewport (N4); Werte von Feldern liest der Schritt nie.
 *
 * Dazu (agent-driven-interactions/62) Text in ein einfaches Feld, eine Option einer
 * Auswahlliste, Scrollen an einem Element und die Breite des Prüftabs, alle über
 * `host.interact` und nur im Prüftab. Vor jeder Eingabe muss der Prüftab noch die
 * registrierte Herkunft zeigen und der Verweis zum gezeigten Dokument gehören;
 * ein Ausschnitt, eine Erwartung oder eine Aufnahme eines Dokuments, das während
 * des Schritts wechselte, kommt nicht zurück. Eingaben geben weder Text noch Wert zurück.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { BrowserReason, DocumentRef, GuestState, TabSource } from '../../shared/browser'
import type { CaptureResult } from '../../shared/browser-capture'
import type { PageRect } from '../../shared/browser-marking'
import type { Refused } from '../../shared/file-problem'
import {
  checkRef,
  MAX_SNAPSHOT_ELEMENTS,
  MAX_SNAPSHOT_NAME,
  readCheckRef,
  type CheckEvidence,
  type CheckFinding,
  type CheckInput,
  type CheckTool
} from '../../shared/studio/check-tab'
import type { StudioRefusal } from '../../shared/studio/studio-refusal'
import type { BrowserHost, GuestControl } from '../ports/browser-host'
import type { WindowConnection } from '../ports/connection'

type Owner = Pick<WindowConnection, 'id' | 'pageId' | 'isClosed' | 'send'>

/** Ein Prüftab, wie die Prüfschritte ihn sehen. */
export interface CheckTabView {
  owner: Owner
  guest: GuestState
  source: TabSource | undefined
  /** Der Prototyp und die Wurzel seiner Datei (agent-driven-interactions/63: Fassung und Stand). */
  prototypeId?: string | undefined
  root?: string | undefined
}

/** Was die Schritte vom Browser-Studio brauchen. */
interface CheckTabs {
  checkTab(tabId: string): CheckTabView | undefined
  navigate(
    owner: Owner,
    tabId: string,
    action: { kind: 'load'; source: TabSource },
    allowed?: () => boolean
  ): Promise<{ documentEpoch: number } | Refused<BrowserReason>>
  capture(
    owner: Owner,
    root: AbsolutePath,
    area: { tabId: string; documentEpoch: number; rect: PageRect }
  ): Promise<CaptureResult>
}

/** Ein Schritt: angenommen mit Ergebnis (und Beleg) oder abgewiesen. */
type CheckAnswer = { ok: true; result: unknown; evidence?: CheckEvidence } | { reason: StudioRefusal }

interface CheckRunParts {
  host: Pick<BrowserHost, 'candidates' | 'outline' | 'pageFacts' | 'press' | 'interact'>
  studio: CheckTabs
  now(): number
}

/** Was der Prüftab gerade zeigt, oder warum nicht. */
interface Shown {
  document: DocumentRef
  source: TabSource | undefined
  route: string
  viewport: { width: number; height: number }
}

/** Die Werkzeuge aus 62, die über `host.interact` eingeben. */
type InputTool = 'check_fill' | 'check_select' | 'check_scroll' | 'dev_resize'
/** Die geplante Eingabe mit dem Ergebnis danach, oder warum es keine gibt. */
type Planned = { action: Parameters<GuestControl>[1]; result: unknown } | { reason: BrowserReason }

/** Ein Problem der Seite ist kein Abweis: Der Agent bekommt es als Ergebnis und kann neu lesen. */
const failed = (reason: BrowserReason): CheckAnswer => ({ ok: true, result: { failed: reason } })

/** Die Herkunft für den Beleg: die Dev-Herkunft oder die Datei des Prototyps. */
const originOf = (source: TabSource | undefined): string =>
  source === undefined ? '' : source.kind === 'url' ? source.origin : source.path

/** Ob der Prüftab noch die registrierte Dev-Herkunft zeigt; eine Datei bleibt beim Adapter (Quellpolicy). */
function sameOrigin(source: TabSource | undefined, url: string): boolean {
  if (source?.kind !== 'url') return true
  try {
    return new URL(url).origin === source.origin
  } catch {
    return false
  }
}

/** Was ein Werkzeug liest, statt einzugeben: Sein Ergebnis gilt nur für das Dokument, das es las. */
const READS: readonly CheckTool[] = ['check_snapshot', 'check_expect', 'check_capture']

/** Die Mitte des sichtbaren Teils eines Rahmens; `undefined`, wenn nichts davon sichtbar ist. */
function visibleCenter(box: PageRect, viewport: { width: number; height: number }) {
  const left = Math.max(box.x, 0)
  const top = Math.max(box.y, 0)
  const right = Math.min(box.x + box.width, viewport.width)
  const bottom = Math.min(box.y + box.height, viewport.height)
  if (right <= left || bottom <= top) return undefined
  return { x: (left + right) / 2, y: (top + bottom) / 2 }
}

function routeOf(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.pathname
  } catch {
    return '/'
  }
}

export function createCheckRun(parts: CheckRunParts) {
  const { host, studio } = parts

  async function shown(tabId: string): Promise<Shown | CheckAnswer> {
    const tab = studio.checkTab(tabId)
    if (!tab || tab.guest.crashed) return { reason: 'no-check-tab' }
    const document = { tabId, documentEpoch: tab.guest.documentEpoch }
    const facts = await host.pageFacts(document, { roles: [], keys: [] })
    if ('reason' in facts) return failed(facts.reason)
    return { document, source: tab.source, route: routeOf(tab.guest.url), viewport: facts.viewport }
  }

  function evidence(at: Shown, finding: CheckFinding, passed: boolean): CheckEvidence {
    return {
      finding,
      passed,
      origin: originOf(at.source),
      at: new Date(parts.now()).toISOString(),
      viewport: at.viewport
    }
  }

  async function snapshot(at: Shown): Promise<CheckAnswer> {
    const found = await host.candidates(at.document)
    if ('reason' in found) return failed(found.reason)
    const elements = found.slice(0, MAX_SNAPSHOT_ELEMENTS).map(({ backendNodeId, role, name }) => ({
      ref: checkRef(at.document.documentEpoch, backendNodeId),
      role,
      name: name.slice(0, MAX_SNAPSHOT_NAME)
    }))
    return { ok: true, result: { route: at.route, viewport: at.viewport, elements } }
  }

  async function expect(at: Shown, input: CheckInput<'check_expect'>): Promise<CheckAnswer> {
    if (input.kind === 'route') {
      const passed = at.route === input.route
      const finding: CheckFinding = { kind: 'route', route: input.route }
      return { ok: true, result: { passed, route: at.route }, evidence: evidence(at, finding, passed) }
    }
    const found = await host.candidates(at.document)
    if ('reason' in found) return failed(found.reason)
    const match = found.find(
      ({ role, name }) => name.trim() === input.name.trim() && (input.role === undefined || role === input.role)
    )
    let passed = false
    if (match) {
      const box = await host.outline({ ...at.document, backendNodeId: match.backendNodeId })
      passed =
        !('reason' in box) &&
        box.width > 0 &&
        box.height > 0 &&
        box.x < at.viewport.width &&
        box.y < at.viewport.height &&
        box.x + box.width > 0 &&
        box.y + box.height > 0
    }
    const finding: CheckFinding = { kind: 'visible', role: match?.role ?? input.role ?? '', name: input.name }
    return { ok: true, result: { passed }, evidence: evidence(at, finding, passed) }
  }

  async function capture(at: Shown, owner: Owner, root: AbsolutePath) {
    const rect = { x: 0, y: 0, width: at.viewport.width, height: at.viewport.height }
    const taken = await studio.capture(owner, root, { ...at.document, rect })
    if ('reason' in taken) return { ok: true as const, result: { failed: taken.reason } }
    const finding: CheckFinding = { kind: 'capture', capture: taken.captureId }
    return { ok: true as const, result: { capture: taken.captureId }, evidence: evidence(at, finding, true) }
  }

  /** Welche Eingabe ein Werkzeug aus 62 in den Prüftab gibt und was es danach meldet; sonst warum nicht. */
  async function inputOf(at: Shown, tool: InputTool, input: CheckInput<CheckTool>): Promise<Planned> {
    if (tool === 'dev_resize') {
      const viewport = { width: (input as CheckInput<'dev_resize'>).width, height: at.viewport.height }
      return { action: { kind: 'viewport', ...viewport }, result: { viewport } }
    }
    const ref = readCheckRef((input as CheckInput<'check_fill'>).ref)
    if (!ref || ref.documentEpoch !== at.document.documentEpoch) return { reason: 'stale-document' }
    if (tool === 'check_fill')
      return {
        action: { kind: 'type', node: ref.node, text: (input as CheckInput<'check_fill'>).text },
        result: { filled: true }
      }
    if (tool === 'check_select') {
      const { label } = input as CheckInput<'check_select'>
      return { action: { kind: 'select', node: ref.node, label }, result: { selected: true } }
    }
    const box = await host.outline({ ...at.document, backendNodeId: ref.node })
    if ('reason' in box) return box
    const center = visibleCenter(box, at.viewport)
    if (!center) return { reason: 'hidden' }
    const deltaY = (input as CheckInput<'check_scroll'>).pixels
    return { action: { kind: 'scroll', deltaY, at: center }, result: { scrolled: true } }
  }

  /** Text, Option, Scrollen, Breite: nur nach `allowed()`, nur auf einem Verweis des gezeigten Dokuments. */
  async function interact(at: Shown, tool: InputTool, input: CheckInput<CheckTool>, allowed: () => boolean) {
    if (!host.interact) return failed('capability-unavailable')
    const planned = await inputOf(at, tool, input)
    if ('reason' in planned) return failed(planned.reason)
    const done = await host.interact(at.document, planned.action, allowed)
    return done === true ? { ok: true as const, result: planned.result } : failed(done.reason)
  }

  async function open(at: Shown, tab: CheckTabView, input: CheckInput<'check_open'>, allowed: () => boolean) {
    if (at.source?.kind !== 'url') return failed('invalid-address')
    const source = { kind: 'url', origin: at.source.origin, route: input.route } as const
    const opened = await studio.navigate(tab.owner, at.document.tabId, { kind: 'load', source }, allowed)
    return 'reason' in opened ? failed(opened.reason) : { ok: true as const, result: { route: input.route } }
  }

  async function click(at: Shown, input: CheckInput<'check_click'>, allowed: () => boolean) {
    const ref = readCheckRef(input.ref)
    if (!ref || ref.documentEpoch !== at.document.documentEpoch) return failed('stale-document')
    const pressed = await host.press({ ...at.document, backendNodeId: ref.node }, allowed)
    return pressed === true ? { ok: true as const, result: { clicked: true } } : failed(pressed.reason)
  }

  /** Ob der Prüftab noch dasselbe Dokument zeigt wie zu Beginn des Schritts. */
  function stillShown(tabId: string, at: Shown): boolean {
    const tab = studio.checkTab(tabId)
    return !!tab && !tab.guest.crashed && tab.guest.documentEpoch === at.document.documentEpoch
  }

  /** Ausschnitt, Erwartung, Aufnahme: lesen, ohne Eingabe in die Seite. */
  function read(at: Shown, tab: CheckTabView, root: AbsolutePath, tool: CheckTool, input: CheckInput<CheckTool>) {
    if (tool === 'check_snapshot') return snapshot(at)
    if (tool === 'check_expect') return expect(at, input as CheckInput<'check_expect'>)
    return capture(at, tab.owner, root)
  }

  /** Eine Eingabe: erst Freigabe und Herkunft direkt davor, dann das Werkzeug. */
  async function act(
    at: Shown,
    tab: CheckTabView,
    tool: CheckTool,
    input: CheckInput<CheckTool>,
    allowed: () => boolean
  ): Promise<CheckAnswer> {
    if (!allowed()) return { reason: 'approval-revoked' }
    // Eine Route führt immer zur registrierten Herkunft zurück; jede andere Eingabe nur auf ihr.
    if (tool === 'check_open') return open(at, tab, input as CheckInput<'check_open'>, allowed)
    if (!sameOrigin(at.source, tab.guest.url)) return failed('blocked-origin')
    if (tool === 'check_click') return click(at, input as CheckInput<'check_click'>, allowed)
    return interact(at, tool as InputTool, input, allowed)
  }

  return {
    /**
     * Ein Schritt im Prüftab `tabId`; `root` ist die Umgebung (Ablage der
     * Aufnahmen). `allowed()` gilt direkt vor jeder Eingabe in die Seite.
     */
    async run(
      tabId: string,
      root: AbsolutePath,
      tool: CheckTool,
      input: CheckInput<CheckTool>,
      allowed: () => boolean
    ): Promise<CheckAnswer> {
      const at = await shown(tabId)
      if ('ok' in at || 'reason' in at) return at
      const tab = studio.checkTab(tabId)
      if (!tab) return { reason: 'no-check-tab' }
      if (!READS.includes(tool)) return act(at, tab, tool, input, allowed)
      const answer = await read(at, tab, root, tool, input)
      // Ein Lesen nach einem Dokumentwechsel gälte einer Seite, die der Prüftab nicht mehr zeigt.
      return 'ok' in answer && !stillShown(tabId, at) ? failed('stale-document') : answer
    }
  }
}

export type CheckRun = ReturnType<typeof createCheckRun>
