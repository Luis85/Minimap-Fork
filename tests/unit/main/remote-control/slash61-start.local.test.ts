// Vom Handy gestartete native Sessions (remote-control/10): was der Hauptprozess selbst prüft und was das Fenster sieht.
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { RemoteStart } from '@src/shared/remote'
import type { NativeCapabilities } from '@src/shared/sessions/native-provider'
import type { NativeAgentProvider } from '@src/main/ports/native-agent-provider'
import type { CheckoutWriter } from '@src/main/ports/native-folders'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared } from './computer'
import type { NativeComputer } from './native-computer'

const tree = absolutePath('/root-tree')
const features = { stream: 'confirmed', sandbox: 'confirmed', 'file-approval': 'confirmed' } as const
const capabilities: NativeCapabilities = {
  version: '1',
  models: [{ id: 'm', efforts: ['low', 'high'], defaultEffort: 'low' }],
  profiles: ['read-only', 'approval', 'workspace', 'full'],
  features: { ...features, 'command-approval': 'confirmed', 'workspace-write': 'confirmed', bypass: 'confirmed' }
}

type Allows = NativeComputer['allows']
async function share(allows?: Allows, provider = fakeNativeProvider('wait'), folders = fakeNativeFolders()) {
  provider.capabilities = async () => ({ value: capabilities })
  const parts = await shared({ allows, folders, provider })
  parts.claude.capabilities = async () => ({ value: capabilities })
  const { chat } = parts
  const starts = chat.starts
  const project = (await starts.projects()).find(({ name }) => name === 'A')!.id
  const order = (part: Partial<RemoteStart> = {}): RemoteStart => ({
    request: crypto.randomUUID(),
    project,
    provider: 'fake',
    model: 'm',
    effort: 'high',
    profile: 'approval',
    folder: 'main',
    prompt: 'Baue den Export',
    ...part
  })
  const begin = (part?: Partial<RemoteStart>, authorized = () => true) => starts.start(order(part), authorized)
  const chats = () => {
    const list = parts.sessions.list(root)
    return 'value' in list ? list.value : []
  }
  return { ...parts, starts, project, order, begin, chats }
}

it.each(['Kontrolle','/','/help','/compact','/befehl Probe'])('Tor Start %s',async(prompt)=>{
 const provider=fakeNativeProvider('complete')
 const start=vi.spyOn(provider,'start')
 const {begin,shares}=await share(undefined,provider)
 try {
   expect(await begin({prompt})).toHaveProperty('row')
   expect(start).toHaveBeenCalledOnce()
   expect(start.mock.calls[0]![0].prompt).toEqual(prompt)
 } finally {shares.dispose()}
})
