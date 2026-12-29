/**
 * Misst den laufenden Server von außen, nur lesend: Das Profil nennt den Prozess (`SingletonLock`), `/proc` seine Werte.
 * Das gibt es so nur unter Linux; sonst bleibt das Protokoll.
 */
import { readFileSync, readlinkSync } from 'node:fs'
import { freemem } from 'node:os'
import { join } from 'node:path'

export interface Reading {
  pid: number
  /** Rechenzeit des Hauptthreads seit seinem Start. */
  cpuMs: number
  memoryMb: number
  /** Offene Verbindungen von Handys. */
  phones: number
  /** Laufende Agenten: Kindprozesse eines Anbieters. */
  agents: number
  freeMb: number
}
export type ServerState = { value: Reading } | { reason: 'not-running' | 'not-measurable' }

/** Remote Control hört am ersten Port, ein Probeserver am zweiten. */
const PORTS = new Set([47831, 47832])
/** Linux nennt Prozessorzeit unabhängig vom Kern in Hundertsteln. */
const MS_PER_TICK = 10
const MB = 1024 * 1024
const ESTABLISHED = '01'

/** Rechenzeit aus `/proc/<pid>/task/<tid>/stat`. Der Name in Klammern kann selbst Leerzeichen und Klammern enthalten. */
export function cpuMsIn(stat: string): number {
  const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
  return (Number(fields[11]) + Number(fields[12])) * MS_PER_TICK
}

export const memoryMbIn = (status: string): number =>
  Math.round(Number(/^VmRSS:\s+(\d+)/m.exec(status)?.[1] ?? 0) / 1024)

/** Bestehende Verbindungen zu den Ports von Remote Control in `/proc/<pid>/net/tcp`. */
export function phonesIn(tcp: string): number {
  const rows = tcp.split('\n').slice(1)
  return rows.filter((row) => {
    const [, local, , state] = row.trim().split(/\s+/)
    return state === ESTABLISHED && PORTS.has(Number.parseInt(local?.split(':')[1] ?? '', 16))
  }).length
}

/** Startet dieser Aufruf einen Agenten? Hilfsprozesse von Chromium tragen `--type=`. */
export const isAgent = (command: string): boolean =>
  !command.includes('--type=') && /(?:^|[/\\])(?:claude|codex|gemini)(?:\.exe)?(?:\0|$)/.test(command)

function textAt(path: string): string {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return ''
  }
}

/** Die Prozessnummer aus dem Schloss des Profils: `<rechner>-<pid>`. */
function pidOf(profile: string): number | undefined {
  try {
    const pid = Number(/-(\d+)$/.exec(readlinkSync(join(profile, 'SingletonLock')))?.[1])
    return Number.isInteger(pid) ? pid : undefined
  } catch {
    return undefined
  }
}

/** `platform` und `proc` nennen nur Tests. */
export function readServer(profile: string, platform: string = process.platform, proc = '/proc'): ServerState {
  if (platform !== 'linux') return { reason: 'not-measurable' }
  const pid = pidOf(profile)
  if (pid === undefined) return { reason: 'not-running' }
  const folder = join(proc, String(pid))
  const stat = textAt(join(folder, 'task', String(pid), 'stat'))
  // Nach einem Absturz bleibt das Schloss liegen, und die Nummer kann inzwischen einem anderen Programm gehören.
  if (!stat || !/electron|minimap/i.test(textAt(join(folder, 'cmdline')))) return { reason: 'not-running' }
  const children = textAt(join(folder, 'task', String(pid), 'children'))
    .split(' ')
    .filter(Boolean)
  return {
    value: {
      pid,
      cpuMs: cpuMsIn(stat),
      memoryMb: memoryMbIn(textAt(join(folder, 'status'))),
      phones: phonesIn(textAt(join(folder, 'net/tcp'))) + phonesIn(textAt(join(folder, 'net/tcp6'))),
      agents: children.filter((child) => isAgent(textAt(join(proc, child, 'cmdline')))).length,
      freeMb: Math.round(freemem() / MB)
    }
  }
}
