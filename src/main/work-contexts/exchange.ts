/**
 * Export einer ausdrücklich gewählten Austauschfassung in eine zugeordnete Arbeitskopie (M15, Ticket 67;
 * D15, D17, D26, D27, D29, ADR 0030, Forschung 48). Nur der Nutzer exportiert. Das Ziel nennt die
 * Oberfläche als Arbeitskopie aus den Zuordnungen (Ticket 75); der Dienst prüft ihre Ordneridentität
 * und den gemeinsamen Git-Ordner wie beim Zuordnen und rät nie einen Ordner.
 *
 * Die Vorschau liest nur: Bestand, Ziel und Datei. Sie bindet Revision, Prüfsumme des Texts, Dateiversion
 * und aufgelöstes Ziel (`ExchangeExpect`). Beim Schreiben rechnet der Dienst alles neu und bricht bei jeder
 * Abweichung ab; die letzte Prüfung von Ziel, Inhalt und Rechten läuft in `change` von `files.update`,
 * unmittelbar vor dem Ersetzen. Der Bestand vermerkt den Versuch davor und die neue Basis erst, wenn die
 * Datei danach den Text enthält. Kein Git: nichts wird gestaged, committet oder gepusht.
 */
import * as v from 'valibot'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { messages } from '../../shared/i18n/current'
import { textDigest } from '../../shared/work-contexts/base-context'
import type { DerivationView } from '../../shared/work-contexts/derivations'
import {
  baseState,
  exchangeDocument,
  exchangeRows,
  type BaseState,
  type ExchangeExpect,
  type ExchangeMaterial,
  type ExchangeOutcome,
  type ExchangeRow,
  type ExchangePreview,
  type ExchangeSelection,
  type ExchangeStop,
  type ExportedDerivation
} from '../../shared/work-contexts/exchange'
import {
  EXCHANGE_FOLDER,
  exchangeFileName,
  type ExchangeDocument,
  readExchange,
  sectionExchangeId,
  writeExchange
} from '../../shared/work-contexts/exchange-format'
import type { WorkContextAccess } from '../../shared/work-contexts/model'
import type { EnvironmentFiles, Resolved, TextVersion } from '../ports/environment-files'
import type { WorkContextStore } from '../ports/work-context-store'
import { checkoutFacts, type FactFiles } from './checkout-facts'
import { writeConfirmed } from './exchange-write'

type Access<T> = Promise<WorkContextAccess<T>>
type Refusal = Exclude<WorkContextAccess<never>, { value: never }>
type ProjectOf = (environment: string) => Promise<{ projectId: string; facts: { anchor: string } } | Refusal>

export type ExchangeFiles = Pick<EnvironmentFiles, 'readText' | 'update' | 'makeFolder' | 'resolve'>

export interface WorkContextExchange {
  /** Die Vorschau gegenüber der Datei in der gewählten Arbeitskopie; schreibt nichts. */
  exportPreview(
    environment: string,
    id: string,
    checkoutId: string,
    selection: ExchangeSelection
  ): Access<ExchangePreview>
  /** Schreibt genau die bestätigte Vorschau, sonst bricht es ab. */
  exportWrite(
    environment: string,
    id: string,
    checkoutId: string,
    selection: ExchangeSelection,
    expect: ExchangeExpect
  ): Access<ExchangeOutcome>
}

/** Ein Pfad, den eben das Dateisystem lieferte (`realPath` der Arbeitskopie), als Marke. */
const rootSchema = v.pipe(v.string(), v.nonEmpty(), v.brand('AbsolutePath'))
const FOLDER = childEntry(ROOT_ENTRY, ...EXCHANGE_FOLDER)
const user = { kind: 'user' } as const

/** Das Ziel ohne Verweis: eine Datei, ihr Fehlen oder ein noch fehlender Ordner; sonst `link`. */
type TargetKey = { kind: 'file' | 'none'; path: string } | { kind: 'folder-missing' } | { kind: 'link' }
function keyOf(resolved: Resolved): TargetKey {
  if (resolved.kind === 'entry')
    return resolved.target === resolved.path ? { kind: 'file', path: resolved.path } : { kind: 'link' }
  if (resolved.kind === 'absent') return { kind: 'none', path: resolved.path }
  if (resolved.kind === 'unreachable' && resolved.reason === 'missing') return { kind: 'folder-missing' }
  return { kind: 'link' }
}
/** Ob das Ziel unmittelbar vor dem Ersetzen noch das der Vorschau ist; einen fehlenden Ordner legte der Dienst an. */
function fits(before: TargetKey, now: TargetKey): boolean {
  if (before.kind === 'folder-missing') return now.kind === 'none'
  return 'path' in before && now.kind === before.kind && now.path === before.path
}

interface Target {
  root: AbsolutePath
  entry: EntryPath
  key: TargetKey
  digest: string
}
interface Computed {
  preview: ExchangePreview
  target: Target
  text: string
  file: TextVersion | undefined
  base: BaseState
  included: { sections: string[]; derivations: string[] }
  projectId: string
}

/** Die Datei am Ziel und was mit ihr geschehen darf; ein Verweis oder eine unlesbare Datei bleibt geschützt. */
async function fileOf(target: Target, material: ExchangeMaterial, io: ExchangeFiles) {
  const read = target.key.kind === 'file' ? await io.readText(target.root, target.entry) : undefined
  const file = read && 'text' in read ? read : undefined
  const foreign = target.key.kind === 'link' || (read !== undefined && !file)
  const base: BaseState = foreign ? { kind: 'protected', cause: 'foreign' } : baseState(material.record, file)
  return { file, base }
}

/** Der Zustand der Vorschau als Wert; geschützt mit Grund. */
function stateOf(
  base: BaseState,
  file: TextVersion | undefined,
  text: string,
  key: TargetKey,
  rows: readonly ExchangeRow[]
): Pick<ExchangePreview, 'state' | 'cause'> {
  if (base.kind === 'protected') return { state: 'protected', cause: key.kind === 'link' ? 'link' : base.cause }
  if (!file) return { state: 'new' }
  // Weicht nur die Kopfzeile ab (etwa die Revision nach einer Änderung an einem privaten Abschnitt), gibt es
  // nichts zu schreiben: Die Datei zeigt denselben freigegebenen Inhalt.
  const unchanged = file.text === text || rows.every((row) => row.change === 'same')
  return { state: unchanged ? 'same' : 'update' }
}

/**
 * Die Zeilen gegenüber der Datei; eine fremde Datei ohne lesbares Format zählt wie keine. Die neue Fassung
 * wird wie die Datei gelesen, damit beide Seiten gleich geglättet sind (Leerraum am Ende, Zeilenenden).
 */
function rowsOf(
  doc: ExchangeDocument,
  text: string,
  file: TextVersion | undefined,
  names: ReadonlyMap<string, string>
) {
  const parsed = file ? readExchange(file.text) : undefined
  const next = readExchange(text)
  return exchangeRows('format' in next ? next : doc, parsed && 'format' in parsed ? parsed : undefined, (key) =>
    names.get(key)
  )
}

const withheldOf = (material: ExchangeMaterial): ExchangePreview['withheld'] => ({
  private: material.withheld.filter((item) => item.cause === 'private').length,
  notExported: material.withheld.filter((item) => item.cause === 'not-exported').length
})

export function exchangeMethods(
  store: WorkContextStore,
  factFiles: FactFiles,
  files: ExchangeFiles | undefined,
  projectOf: ProjectOf,
  now: () => number
): WorkContextExchange {
  const words = () => messages()
  /** Die zugeordnete Arbeitskopie, wenn sie heute derselbe Ordner desselben Repositorys ist. */
  async function targetOf(
    project: { projectId: string; facts: { anchor: string } },
    id: string,
    checkoutId: string,
    io: ExchangeFiles
  ): Promise<Target | Refusal> {
    const pairs = await store.assignments(project.projectId)
    if (!('value' in pairs)) return pairs
    const pair = pairs.value.find((item) => item.contextId === id && item.checkoutId === checkoutId)
    if (!pair) return { reason: 'not-found' }
    const facts = await checkoutFacts(pair.path, factFiles)
    if (!facts || facts.kind === 'unreadable' || facts.folder !== pair.folder || facts.anchor !== project.facts.anchor)
      return { reason: 'unavailable' }
    const root = v.parse(rootSchema, facts.path)
    const entry = childEntry(FOLDER, exchangeFileName(id))
    if (!entry) return { reason: 'invalid' }
    const key = keyOf(await io.resolve(root, entry))
    // Ob die Datei da ist, gehört zur Datei, nicht zum Ziel: Eine gelöschte Datei ergibt `file`, nicht `target`.
    const place = key.kind === 'file' || key.kind === 'none' ? { kind: 'plain', path: key.path } : key
    return { root, entry, key, digest: textDigest(JSON.stringify([checkoutId, facts.folder, place])) }
  }

  /** Die gewählten Ableitungen nach ihrer Prüfung für den Export, unmittelbar jetzt. */
  async function derivedOf(projectId: string, id: string, chosen: readonly string[]) {
    const derived: ExportedDerivation[] = []
    const refused: { id: string; cause: string }[] = []
    if (!chosen.length) return { derived, refused }
    const listed = await store.derivations(projectId, id, { recipient: user, at: now() })
    const kinds = new Map(('value' in listed ? listed.value : []).map((doc: DerivationView) => [doc.id, doc.kind]))
    for (const derivationId of chosen) {
      const use = await store.useDerivation(projectId, id, derivationId, 'export', { recipient: user, at: now() })
      const kind = kinds.get(derivationId)
      if ('value' in use && use.value.kind === 'usable' && kind)
        derived.push({ id: derivationId, heading: words().workContextDerivations.kinds[kind], text: use.value.text })
      else
        refused.push({
          id: derivationId,
          cause: 'value' in use && use.value.kind === 'locked' ? use.value.cause : 'unclear'
        })
    }
    return { derived, refused }
  }

  /** Die neue Fassung aus Bestand und Auswahl; ändert sich Inhalt oder Recht, ändert sich ihr Text. */
  async function documentOf(projectId: string, id: string, checkoutId: string, selection: ExchangeSelection) {
    const material = await store.exchangeMaterial(projectId, id, checkoutId)
    if (!('value' in material)) return material
    const { derived, refused } = await derivedOf(projectId, id, selection.derivations)
    const kinds: Record<string, string> = words().workContextStructure.kinds
    const heading = (section: ExchangeMaterial['sections'][number]) =>
      section.name ?? kinds[section.kind] ?? kinds[section.section] ?? words().workContextStructure.structure.own
    const doc = exchangeDocument(id, material.value, selection, derived, heading)
    return { value: { material: material.value, doc, text: writeExchange(doc), refused, heading } }
  }

  async function compute(
    environment: string,
    id: string,
    checkoutId: string,
    selection: ExchangeSelection
  ): Promise<{ value: Computed } | Refusal> {
    if (!files) return { reason: 'unavailable' }
    const project = await projectOf(environment)
    if ('reason' in project) return project
    const target = await targetOf(project, id, checkoutId, files)
    if ('reason' in target) return target
    const built = await documentOf(project.projectId, id, checkoutId, selection)
    if (!('value' in built)) return built
    const { material, doc, text, refused, heading } = built.value
    const { file, base } = await fileOf(target, material, files)
    const names = new Map(
      material.sections.map((section) => [sectionExchangeId(id, section.section), heading(section)])
    )
    const rows = rowsOf(doc, text, file, names)
    const preview: ExchangePreview = {
      path: target.entry,
      checkoutId,
      ...stateOf(base, file, text, target.key, rows),
      rows,
      withheld: withheldOf(material),
      choices: material.sections.map((section) => ({
        section: section.section,
        name: heading(section),
        entries: section.entries.length
      })),
      refused,
      expect: {
        revision: material.revision,
        digest: textDigest(text),
        file: file?.version ?? 'absent',
        target: target.digest
      }
    }
    const included = {
      sections: selection.sections.filter((key) => names.has(sectionExchangeId(id, key))),
      derivations: doc.derived.map((item) => item.id)
    }
    return { value: { preview, target, text, file, base, included, projectId: project.projectId } }
  }

  /** Welcher Teil der Bindung abweicht; `undefined`, wenn die Vorschau noch gilt. */
  function drift(expect: ExchangeExpect, now: ExchangeExpect): ExchangeStop | undefined {
    if (expect.target !== now.target) return 'target'
    if (expect.file !== now.file) return 'file'
    return expect.revision !== now.revision || expect.digest !== now.digest ? 'content' : undefined
  }

  return {
    async exportPreview(environment, id, checkoutId, selection) {
      const computed = await compute(environment, id, checkoutId, selection)
      return 'value' in computed ? { value: computed.value.preview } : computed
    },
    async exportWrite(environment, id, checkoutId, selection, expect) {
      const computed = await compute(environment, id, checkoutId, selection)
      if (!('value' in computed)) return computed
      const { preview, target, text, file, base, included, projectId } = computed.value
      const stopped = (cause: ExchangeStop) => ({ value: { kind: 'stopped' as const, cause } })
      const moved = drift(expect, preview.expect)
      if (moved || !files || !FOLDER) return stopped(moved ?? 'target')
      if (base.kind === 'protected') return stopped('protected')
      return writeConfirmed(
        store,
        files,
        { projectId, id, checkoutId },
        {
          root: target.root,
          entry: target.entry,
          folder: FOLDER,
          folderMissing: target.key.kind === 'folder-missing',
          text,
          file,
          base,
          included,
          expect,
          sameTarget: (resolved) => fits(target.key, keyOf(resolved)),
          async sameContent() {
            const again = await documentOf(projectId, id, checkoutId, selection)
            return (
              'value' in again &&
              again.value.material.revision === expect.revision &&
              textDigest(again.value.text) === expect.digest
            )
          }
        }
      )
    }
  }
}
