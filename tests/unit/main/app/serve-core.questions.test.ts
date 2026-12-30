/**
 * Eine Frage des Agenten im Server ohne Fenster (remote-control/431, kritisch): `minimap serve` im ganzen Zusammenbau, vom
 * Speicher im Profil bis zum gekoppelten Gerät und zurück.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { platform } from '@src/main/adapters/platform'
import type { AppParts } from '@src/main/app/app-parts'
import { serveCore } from '@src/main/app/serve-core'
import type { PairedDevices, RemoteChat, RemoteControl } from '@src/main/ports/remote-control'
import { eventIdFrom, interactionIdFrom } from '@src/shared/interactions/ids'
import { memoryDeviceFile, type MemoryDeviceFile } from '@tests/fakes/devices'
import { memoryGrantJournalFile, type MemoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { fakeRemoteShare } from '@tests/fakes/remote-share'
import { chatFilesIn } from '../adapters/app-data/chat-files.testutil'
import { chat as storedChat } from '../adapters/app-data/native-history.testutil'
import { fakeShell, parts, run, started, useComposeFolder } from './compose-fakes'
import { project } from './serve-core.board.testutil'
import { channel } from './serve-core.testutil'

useComposeFolder()

const inProfile = (name: string): string => join(run.folder, name)
const readJson = (name: string) => JSON.parse(readFileSync(inProfile(name), 'utf8'))

/** Ein Projekt mit einem Chat, dessen Agent eine Auswahl erfragt und danach aufgehört hat. */
function furnished(): string {
  const folder = project()
  const entry = { ...storedChat(0, 1), environment: folder, cwd: folder }
  const session = entry.conversation.snapshot.sessionId
  const interaction = {
    ...{ id: 'frage', owner: { environmentId: folder, principal: 'claude', sessionId: session } },
    ...{ purpose: 'decision', mode: 'blocking', level: 'quick', title: 'Farbe', version: 1, revision: 1 },
    ...{ state: 'pending', events: [], acknowledged: 0 },
    content: {
      ...{ type: 'choice', question: 'Welche Farbe?' },
      options: [
        { id: 'rot', label: 'Rot' },
        { id: 'blau', label: 'Blau' }
      ]
    }
  }
  const record = {
    revisions: [{ interaction, view: { branches: { active: {}, inactive: {} } }, savedAt: Date.now() }],
    outbox: []
  }
  writeFileSync(inProfile('native-sessions.json'), JSON.stringify({ format: 1, entries: [entry] }))
  const environments = { [folder]: { interactions: { frage: record }, quarantine: [] } }
  writeFileSync(inProfile('interactions.json'), JSON.stringify({ format: 1, environments }))
  writeFileSync(inProfile('settings.json'), JSON.stringify({ remoteControlAutoStart: true }))
  return folder
}

/** Kopplungen und Rechte im Profil; sie überdauern den Neustart. */
interface Paired {
  file: MemoryDeviceFile
  journal: MemoryGrantJournalFile
}

/** Die Chats liegen auf der Platte wie im echten Profil: Sie ziehen beim ersten Start um und sind beim zweiten noch da. */
const profile: AppParts['profile'] = (file, log, paths) => {
  const data = createAppData(file, log)
  return { ...jsonProfile(data, log, paths), history: chatHistory(data, chatFilesIn(run.folder), log) }
}

/** Der Server mit der Freigabe, die er beim Start selbst einschaltet; ein Fenster gibt es nicht. */
async function served(
  folder: string,
  { file, journal }: Paired
): Promise<{ chat: RemoteChat; devices: PairedDevices; end(): void }> {
  started.visible = false
  const remote = vi.fn<RemoteControl>(async () => fakeRemoteShare())
  const all = parts(platform.id)
  const app = serveCore(
    { ...all, deviceFile: () => file, grantJournalFile: () => journal, native: { ...all.native, remote }, profile },
    fakeShell().shell,
    channel().port,
    [folder]
  )
  onTestFinished(() => app.dispose())
  await vi.waitFor(() => expect(remote).toHaveBeenCalledOnce(), { timeout: 10_000 })
  const [chat, devices] = remote.mock.lastCall!
  return { chat, devices, end: () => app.dispose() }
}

it('steht am Handy zu lesen, ohne das Recht bleibt sie offen, mit ihm gilt die Antwort und liegt im Profil', async () => {
  const folder = furnished()
  const events = () => readJson('interactions.json').environments[folder].interactions.frage.revisions.at(-1)
  const paired = { file: memoryDeviceFile(), journal: memoryGrantJournalFile() }
  const first = await served(folder, paired)
  const phone = await first.devices.pair('iPhone')
  if ('reason' in phone) throw new Error(phone.reason)
  const orderFor = (chat: string) => ({
    ...{ session: chat, question: interactionIdFrom('frage')! },
    answer: { version: 1, eventId: eventIdFrom('handy')!, action: 'option' as const, optionId: 'blau' }
  })
  const reader = first.chat.withToken(phone.token)
  // Nach dem Neustart ist der Chat beendet; ohne die offene Frage stünde er nicht mehr da.
  await vi.waitFor(async () => expect(await reader.list()).toMatchObject([{ status: 'needs-you' }]))
  const { id } = (await reader.list())[0]!
  expect((await reader.read(id))?.questions).toMatchObject([{ id: 'frage', state: 'open' }])
  expect(await reader.answer(orderFor(id))).toHaveProperty('reason')
  expect(events().interaction.events).toEqual([])
  first.end()

  // Ein Recht gilt nur, wenn Liste und Journal es nennen, wie nach dem Haken am Rechner.
  const device = paired.file.stored[0]!
  Object.assign(device, { control: true })
  const about = { device: device.id, hash: device.hash, at: Date.now() }
  paired.journal.append([{ kind: 'device-right-granted', ...about, right: 'control' }])
  const allowed = (await served(folder, paired)).chat.withToken(phone.token)
  await vi.waitFor(async () => expect(await allowed.list()).toMatchObject([{ asks: { subject: 'Farbe' } }]), {
    timeout: 8_000
  })
  const again = (await allowed.list())[0]!.id
  expect(await allowed.answer(orderFor(again))).toMatchObject({ taken: true, question: { state: 'answered' } })
  expect(events().interaction.events).toMatchObject([{ kind: 'answer', payload: { optionId: 'blau' } }])
  // Beantwortet braucht er niemanden mehr, verschwindet aber nicht unter dem Finger.
  expect(await allowed.list()).toEqual([expect.not.objectContaining({ status: 'needs-you' })])
}, 30_000)
