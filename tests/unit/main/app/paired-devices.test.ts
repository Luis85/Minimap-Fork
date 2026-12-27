/**
 * Gekoppelte Geräte im ganzen Zusammenbau (agenten-zugriff/59), bedient über die Kanäle des Fensters und die Tür: Sie
 * überstehen einen Neustart, gelten nur mit ihrer Zeile im Journal, und kein Client ändert sie.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { platform } from '@src/main/adapters/platform'
import { expect, it, vi } from 'vitest'
import type { PairedDevices, RemoteControl } from '@src/main/ports/remote-control'
import { agentAccess } from '@src/shared/contract/agent-access'
import { grantJournal } from '@src/shared/contract/grant-journal'
import { native } from '@src/shared/contract/native'
import { fingerprintOf } from '@tests/devices/certificate-conformance'
import { memoryCertificateFile } from '@tests/fakes/certificate-file'
import { memoryDeviceFile } from '@tests/fakes/devices'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { fakeRemoteShare } from '@tests/fakes/remote-share'
import { pairOne } from '@tests/support/device-stock'
import { parts, run, settle, useComposeFolder } from './compose-fakes'
import { started } from './grant-journal.testutil'

useComposeFolder()

/** Eine App, deren Server der Test ist: `server` bekommt die Geräte, wie der echte sie bekäme. */
async function running(file = memoryDeviceFile(), entries = memoryGrantJournalFile()) {
  let server: PairedDevices | undefined
  const remote = vi.fn<RemoteControl>(async (_chat, devices) => {
    server = devices
    return fakeRemoteShare()
  })
  const more = { deviceFile: () => file, native: { ...parts(platform.id).native, remote } }
  const app = await started(entries, undefined, more)
  const change = (input: object) => app.call(native.remote, input) as Promise<Record<string, unknown>>
  await change({ enabled: true })
  return { app, change, entries, file, server: server! }
}

it('koppeln, Neustart, entfernen: Das Gerät gilt weiter und nach dem Entfernen nie wieder', async () => {
  const first = await running()
  const token = await pairOne(first.server)
  const [stored] = first.file.stored
  const device = stored!.id
  expect(await first.change({ enabled: false, device, control: true })).toMatchObject({ devices: [{ control: true }] })
  first.app.stop()

  const second = await running(first.file, first.entries)
  expect(second.server.recognize(token)).toEqual({ id: device, control: true, start: false })
  expect(await second.app.call(grantJournal.page, { limit: 5, everyFolder: false })).toMatchObject({
    value: { entries: expect.arrayContaining([expect.objectContaining({ kind: 'device-paired', device })]) }
  })
  await second.change({ enabled: false })
  expect(await second.change({ enabled: false, device })).toEqual({ reason: 'off' })
  second.app.stop()

  // Von Hand wieder eingetragen: Die letzte Zeile ist ein Widerruf.
  second.file.stored = [{ ...stored!, control: true }]
  const third = await running(first.file, first.entries)
  expect(third.server.recognize(token)).toBeUndefined()
  expect(await third.change({ enabled: true, inspect: true })).toMatchObject({ notices: [{ kind: 'removed', device }] })
  third.app.stop()
  await settle()
  const written = JSON.stringify([first.entries.entries, first.file.stored])
  const log = readFileSync(join(run.folder, 'logs', 'main.log'), 'utf8')
  expect(log).toContain('agent-api.devices')
  for (const text of [written, log]) expect(text).not.toContain(token)
})

it('ein ungespeicherter Entzug kommt beim Beenden noch hinein, wenn sich dann wieder schreiben lässt', async () => {
  const { app, change, entries, file, server } = await running()
  const token = await pairOne(server)
  const { id } = server.recognize(token)!
  file.failWrites = entries.failWrites = true
  expect(await change({ enabled: false, device: id })).toMatchObject({ unsaved: 'removal-unsaved' })
  file.failWrites = entries.failWrites = false
  await app.quit()
  expect(file.stored).toEqual([])
  const next = await running(file, entries)
  expect(next.server.recognize(token)).toBeUndefined()
})

it('ein Client mit „Steuern“ gibt keinem Gerät ein Recht und entfernt keines', async () => {
  const { app, server } = await running()
  const token = await pairOne(server)
  const { id } = server.recognize(token)!
  const { holder, token: client } = await app.tokenOfWindow()
  await app.call(agentAccess.setPreGrant, { holder, level: 'control' })
  for (const argv of [
    ['devices', 'set-rights', '--device', id, '--control'],
    ['devices', 'revoke', '--device', id],
    ['devices', 'revoke-all']
  ])
    expect(await app.cli(argv, client), argv.join(' ')).toMatchObject({ ok: false, reason: 'human-only' })
  // Ein Gerätetoken öffnet die lokale Tür nicht.
  expect(await app.cli(['devices', 'revoke-all'], token)).toMatchObject({ ok: false })
  expect(server.recognize(token)).toEqual({ id, control: false, start: false })
})

it('ein geändertes Zertifikat hält das Einschalten auf, bis das Fenster es bestätigt; kein Client kann das (agenten-zugriff/63)', async () => {
  const [known, swapped] = [fingerprintOf('AA'), fingerprintOf('BB')]
  const certificateFile = memoryCertificateFile(known)
  // Der Server fragt den Kern mit dem Zertifikat, das er im Ordner fand.
  const remote = vi.fn<RemoteControl>(async (_chat, _devices, certificate) => {
    const answer = await certificate.check({ fingerprint: swapped, custom: true })
    return 'reason' in answer ? answer : fakeRemoteShare()
  })
  const entries = memoryGrantJournalFile()
  const more = { certificateFile: () => certificateFile, native: { ...parts(platform.id).native, remote } }
  const app = await started(entries, undefined, more)
  const waiting = { certificate: { fingerprint: swapped, custom: true, known } }
  expect(await app.call(native.remote, { enabled: true })).toEqual({ reason: 'certificate-changed', ...waiting })

  const { holder, token: client } = await app.tokenOfWindow()
  await app.call(agentAccess.setPreGrant, { holder, level: 'control' })
  const accept = ['devices', 'accept-certificate', '--fingerprint', swapped]
  expect(await app.cli(accept, client)).toMatchObject({ ok: false, reason: 'human-only' })
  expect(certificateFile.stored).toBe(known)

  expect(await app.call(native.remote, { enabled: true, certificate: swapped })).toHaveProperty('url')
  expect(certificateFile.stored).toBe(swapped)
  expect(entries.entries).toContainEqual(
    expect.objectContaining({ kind: 'certificate-confirmed', fingerprint: swapped })
  )
  app.stop()
})
