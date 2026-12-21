import { expect, it } from 'vitest'
import { parseCommand, commandConfig } from '@src/main/app/autopilot-command'
import { DEFAULT_AUTOPILOT } from '@src/shared/autopilot/config'

it('liest alle Schalter und übernimmt nur gesetzte Werte', () => {
  const command = parseCommand([
    'ordner',
    '--concurrency',
    '3',
    '--fetch',
    '5m',
    '--review-limit',
    '0',
    '--effort',
    'high',
    '--model',
    'opus',
    '--permission-mode',
    'auto',
    '--save',
    '--json',
    '--cleanup-merged'
  ])
  expect(command).toMatchObject({ folder: 'ordner', save: true, json: true })
  if ('reason' in command) throw Error()
  expect(commandConfig(command, { ...DEFAULT_AUTOPILOT, concurrency: 2, trigger: 'test' })).toMatchObject({
    concurrency: 3,
    fetchMinutes: 5,
    reviewLimit: 0,
    cleanupMerged: true,
    effort: 'high',
    model: 'opus',
    permissionMode: 'auto',
    trigger: 'test'
  })
})
it.each([
  '--incorrect',
  '--concurrency 0',
  '--concurrency 5',
  '--permission-mode bypassPermissions',
  '--fetch -1',
  '--review-limit 1.5',
  '--effort XXX',
  '--model --json'
])('lehnt %s ab', (arg) => {
  expect(parseCommand(['ordner', ...arg.split(' ')])).toEqual({ reason: 'invalid' })
})
