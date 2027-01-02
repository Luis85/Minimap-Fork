/** Wer dasselbe Board liest, während es schon jemand tut, teilt sich eine Lesung (remote-control/373). */
import { expect, it } from 'vitest'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { absolutePath } from '@src/shared/brands'
import { boardParts } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'

const ENV = absolutePath('/env')

/** `passes`: wie oft der Basisordner gelistet wurde, also wie oft jemand das Board las. */
function counted() {
  const inside = memoryFiles({ '.scratch/alpha/issues/01-t.md': '# 01: eins\n\n**Status:** ready-for-agent\n' })
  let passes = 0
  const files: EnvironmentFiles = {
    ...inside,
    list: (folder, ...rest) => {
      if (rest[0] === '.scratch') passes++
      return inside.list(folder, ...rest)
    }
  }
  return { board: boardParts(files).board, files, passes: () => passes }
}

it('teilt eine laufende Lesung nicht, sie könnte schon alt sein, aber die eine danach', async () => {
  const { board, passes } = counted()
  const first = board.read(ENV, '.scratch')
  while (passes() === 0) await Promise.resolve()
  const later = await Promise.all(Array.from({ length: 5 }, () => board.read(ENV, '.scratch')))
  expect(passes()).toBe(2)
  for (const { tickets } of [await first, ...later]) expect(tickets.map(({ number }) => number)).toEqual(['01'])
})

it('liest für einen geprüften Blick zuerst selbst: Der listet nur noch auf und liest keinen Text einzeln', async () => {
  const { board, files, passes } = counted()
  const asked: string[] = []
  const guarded: EnvironmentFiles = {
    ...files,
    readText: (folder, entry, ...rest) => {
      asked.push(entry)
      return files.readText(folder, entry, ...rest)
    }
  }
  const { tickets } = await board.read(ENV, '.scratch', guarded)
  expect(tickets.map(({ number }) => number)).toEqual(['01'])
  expect(passes()).toBe(2)
  // Die Folge der Tickets ist eine kleine Datei, kein Ticket; sie liest jeder mit den Dateien, wie er sie sieht.
  expect(asked).toEqual(['.minimap/ticket-order.json'])
})

it('gibt einem geprüften Blick nichts, was ihm seine eigene Auflistung nicht zeigt', async () => {
  const { board, files } = counted()
  await board.read(ENV, '.scratch')
  const blind: EnvironmentFiles = {
    ...files,
    readText: async () => ({ reason: 'credential-file' }),
    list: async (...asked) => {
      const listed = await files.list(...asked)
      return 'reason' in listed ? listed : listed.map(({ stamp: _stamp, ...entry }) => entry)
    }
  }
  const { tickets, unreadable } = await board.read(ENV, '.scratch', blind)
  expect(tickets).toEqual([])
  expect(unreadable).toEqual(['.scratch/alpha/issues/01-t.md'])
})

it('liest danach wieder frisch', async () => {
  const { board, passes } = counted()
  await board.read(ENV, '.scratch')
  await board.read(ENV, '.scratch')
  expect(passes()).toBe(2)
})
