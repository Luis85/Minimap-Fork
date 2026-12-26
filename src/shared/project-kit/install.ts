/**
 * Der Zustand des Projekt-Kits in einem Projekt (geteilte-domaene/11, ADR 0055): rein aus dem, was unter
 * `.minimap/kit.mjs` liegt, und der Vorlage aus der App. Lesen und Schreiben stehen in `src/main/setup/project-kit.ts`;
 * hier die geschlossenen Mengen, die Hauptprozess und Oberfläche teilen.
 */
import type { Sha256OfText } from '../text-shape'
import { readKitHead } from './head'

/** Die vier Zustände: *nicht eingerichtet*, *aktuell*, *veraltet*, *abweichend*. */
export const KIT_STATES = ['missing', 'current', 'outdated', 'modified'] as const
type KitState = (typeof KIT_STATES)[number]

/**
 * Warum eine Datei *abweichend* ist:
 * - `edited`: Sie trägt den Marker, aber ihr Text passt nicht zur Prüfsumme.
 * - `newer`: ein unverändertes Kit mit höherer Fassung als die der App.
 * - `unmarked`: Die erste Zeile ist nicht die eines Kits.
 * - `link`: Der Ordner oder die Datei ist ein Verweis; sie gilt als fremd.
 * - `unreadable`: Dort liegt etwas anderes als eine lesbare Textdatei; auch das gilt als fremd.
 */
export const KIT_DEVIATIONS = ['edited', 'newer', 'unmarked', 'link', 'unreadable'] as const
type KitDeviation = (typeof KIT_DEVIATIONS)[number]

/** Was unter `.minimap/kit.mjs` liegt: nichts, eine Textdatei oder etwas, das Minimap nicht anfasst. */
export type KitOnDisk = { kind: 'missing' } | { kind: 'file'; text: string } | { kind: 'link' | 'unreadable' }

/** Der Zustand für Fenster und Agenten. */
export interface KitStatus {
  state: KitState
  /** Nur bei `modified`, sonst `null`. */
  deviation: KitDeviation | null
  /** Die Fassung im Kopf der Datei; `null` ohne Marker. */
  installed: number | null
  /** Die Fassung, die Minimap schreiben würde. */
  offered: number
  /** Schreiben würde etwas ändern und ist möglich. */
  writable: boolean
  /** Die Datei trägt den Marker des Kits, Minimap darf sie löschen. */
  removable: boolean
}

/** „Schreiben“ (einrichten, aktualisieren, ersetzen) oder „Entfernen“. */
export const KIT_ACTIONS = ['write', 'remove'] as const
export type KitAction = (typeof KIT_ACTIONS)[number]

const lf = (text: string): string => text.replace(/\r\n/g, '\n')

function stateOf(text: string, template: string, sha256: Sha256OfText): Pick<KitStatus, 'state' | 'deviation'> {
  const head = readKitHead(text)
  if (!head) return { state: 'modified', deviation: 'unmarked' }
  if (sha256(head.content) !== head.checksum) return { state: 'modified', deviation: 'edited' }
  if (lf(text) === lf(template)) return { state: 'current', deviation: null }
  if (head.version > (readKitHead(template)?.version ?? 0)) return { state: 'modified', deviation: 'newer' }
  return { state: 'outdated', deviation: null }
}

/** Der Zustand gegen die Vorlage. Zeilenenden zählen nicht: Ein Checkout mit `autocrlf` ist *aktuell*. */
export function kitStatus(disk: KitOnDisk, template: string, sha256: Sha256OfText): KitStatus {
  const offered = readKitHead(template)?.version ?? 0
  if (disk.kind === 'missing')
    return { state: 'missing', deviation: null, installed: null, offered, writable: true, removable: false }
  if (disk.kind !== 'file')
    return { state: 'modified', deviation: disk.kind, installed: null, offered, writable: false, removable: false }
  const found = stateOf(disk.text, template, sha256)
  const installed = readKitHead(disk.text)?.version ?? null
  return { ...found, installed, offered, writable: found.state !== 'current', removable: installed !== null }
}

/**
 * Verlöre der Mensch mit der Aktion etwas, das nicht von Minimap stammt? Dann läuft sie nur mit seiner ausdrücklichen
 * Bestätigung. Ein unverändertes Kit mit höherer Fassung lässt sich ohne Verlust entfernen, aber nicht still ersetzen.
 */
export const needsReplace = ({ state, deviation }: Pick<KitStatus, 'state' | 'deviation'>, action: KitAction) =>
  state === 'modified' && !(action === 'remove' && deviation === 'newer')
