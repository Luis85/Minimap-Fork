// Ticket 38: Das Ziel einer Übernahme nennt Art und Pfad; jede Art meint nur ihre Dateien. Die Konfiguration von
// Claude Code, Git und node_modules sind bei jeder Art gesperrt (ADR 0028).
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { documentTargetSchema, fitsDocument, lockedTarget } from '@src/shared/interactions/document-target'

const accepts = (target: unknown) => v.safeParse(documentTargetSchema, target).success

describe('Ziel einer Übernahme', () => {
  it('nimmt ohne Art eine Markdown-Spezifikation wie in Ticket 16', () => {
    expect(accepts({ path: 'docs/spec.md' })).toBe(true)
    expect(accepts({ path: 'docs/spec.txt' })).toBe(false)
  })

  it('prüft den Pfad je Art', () => {
    expect(fitsDocument('ticket', '.scratch/release/issues/07-pilot.md')).toBe(true)
    expect(fitsDocument('ticket', '.scratch/release/spec.md')).toBe(false)
    expect(fitsDocument('adr', 'docs/adr/0031-pilot.md')).toBe(true)
    expect(fitsDocument('adr', 'docs/0031-pilot.md')).toBe(false)
    expect(fitsDocument('decision_log', 'specs/entscheidungen.md')).toBe(true)
    expect(fitsDocument('config', '.minimap/release.JSON')).toBe(true)
    expect(fitsDocument('config', 'release.yaml')).toBe(false)
  })

  it('verlangt die Stelle genau bei einer Konfiguration', () => {
    expect(accepts({ kind: 'config', path: 'a.json', pointer: '/release' })).toBe(true)
    expect(accepts({ kind: 'config', path: 'a.json' })).toBe(false)
    expect(accepts({ kind: 'spec', path: 'a.md', pointer: '/release' })).toBe(false)
    expect(accepts({ kind: 'config', path: 'a.json', pointer: 'release' })).toBe(false)
    expect(accepts({ kind: 'config', path: 'a.json', pointer: '/constructor' })).toBe(false)
    expect(accepts({ kind: 'config', path: 'a.json', pointer: '/a/b/c/d/e/f/g/h/i' })).toBe(false)
  })

  it('sperrt Konfiguration und Anweisungen der Agenten, Git und Abhängigkeiten in jeder Tiefe', () => {
    for (const path of ['.mcp.json', 'sub/.MCP.json', '.claude/settings.json', 'a/.Claude/x.md', '.git/x.md'])
      expect(lockedTarget(path)).toBe(true)
    expect(lockedTarget('node_modules/x/README.md')).toBe(true)
    // Windows löst `.claude.` und `.claude ` zu `.claude` auf; ein Kurzname könnte dorthin zeigen.
    for (const path of [
      '.claude./settings.json',
      '.claude /settings.json',
      '.git./x.md',
      'CLAUDE~1/x.md',
      'a/.mcp.json.'
    ])
      expect(lockedTarget(path)).toBe(true)
    for (const path of ['CLAUDE.md', 'sub/AGENTS.md', 'GEMINI.md', '.codex/config.toml', '.gemini/settings.json'])
      expect(lockedTarget(path)).toBe(true)
    expect(lockedTarget('docs/claude-notizen.md')).toBe(false)
    expect(accepts({ kind: 'config', path: '.mcp.json', pointer: '/mcpServers' })).toBe(false)
    expect(accepts({ kind: 'spec', path: '.claude/agents/x.md' })).toBe(false)
  })

  it('nimmt keine Pfade, die den Arbeitsordner verlassen', () => {
    expect(accepts({ path: '../spec.md' })).toBe(false)
    expect(accepts({ path: '/etc/spec.md' })).toBe(false)
    expect(accepts({ path: 'C:\\spec.md' })).toBe(false)
  })
})
