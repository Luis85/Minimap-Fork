/** A22, agents-actors-and-personas/78. Auch die Typen eines Fachdiensts gehören hinter seinen Port. */
import { posix } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { bypasses } from './harness-grenze'
import { sources } from './quellen'

const root = 'src/main/agents/'
const probe = root + 'probe.ts'

function findings({file, text}: {file:string; text:string}): string[] {
  return bypasses(file, text)
}

describe('Die Agentenlaufzeit greift über das Tor auf Fachdienste zu (agents-actors-and-personas/78)', () => {
  it('prüft alle Agentenmodule einschließlich ihrer Unterordner', () => {
    const modules = sources.filter(({file}) => file.startsWith(root))
    expect(modules.length).toBeGreaterThan(0)
    expect(modules.flatMap(findings)).toEqual([])
  })

  it.each([
    "import { createNativeSessions } from '../sessions'",
    "import type { Board as B } from '../board'",
    "import '../agent-api'",
    "export { load } from '../adapters/app-data'",
    "export type { Projects } from '@src/main/projects'",
    "export * from '@src/main/agents/../sessions/index.ts'",
    "type Store = import('../settings').Settings",
    "const late = import('../ports/../sessions?raw')",
    'const late = import(`../sessions`)',
    "const late = import(service)",
    "import cli = require('../providers')",
    "const cli = require('../providers')",
    "const cli = module.require('../providers')",
    "import * as fs from 'node:fs'",
    "import { Session } from '../agents-private'",
    'turns.startTurn(input, signal)',
    "const ask = turns['startTurn']",
    "const { startTurn: ask } = turns"
  ])('meldet %s', (text) => {
    expect(findings({file:probe,text})).toContainEqual(expect.stringContaining(probe + ':1'))
  })

  it('erlaubt eigene Bausteine, Ports, gemeinsame Typen und die Schema-Prüfung', () => {
    const text = `
      import { runThought } from '../thought'
      import type { Logger } from '../../ports/logger'
      import { tick } from '@src/shared/agents/tick'
      import * as v from 'valibot'
      export type ID = import('../../../shared/brands').SessionId
      // turns.startTurn() und import('../sessions') stehen nur im Kommentar.
    `
    expect(findings({file:root+'nested/probe.ts',text})).toEqual([])
  })
})
