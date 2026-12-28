import { help, probe } from './test-protocol'
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { nativeClaudeProvider } from '@src/main/adapters/claude-native'
import { readOutput } from '@src/main/adapters/claude-native/output'
import type { Print } from '@src/main/adapters/claude-native/access'
import type { CheckoutOwners } from '@src/main/ports/checkout-owners'
import { nativeOpen, nativeResume, nativeStart } from '@src/shared/sessions/native-provider'
import { nativeEvent, type NativeEvent } from '@src/shared/sessions/native-session'
import { cliCallsOver } from '@tests/fakes/cli-calls'

const sessionId = 'e27bedb3-e7c3-49ad-b11b-a1a8435f1072'
const other = '09087ae4-2ea6-4102-a43f-235d0bbf9c23'
const auth = {
  loggedIn: true,
  email: 'user@example.org',
  orgId: 'org',
  authMethod: 'claude.ai',
  apiProvider: 'firstParty',
  subscriptionType: 'pro'
}
const init = { type: 'system', subtype: 'init', session_id: sessionId, tools: [], mcp_servers: [] }
const delta = {
  type: 'stream_event',
  session_id: sessionId,
  event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Antwort' } }
}
const result = { type: 'result', session_id: sessionId, is_error: false, subtype: 'success', result: 'Antwort' }
const exit = { exitCode: 0, stderr: '' }
const cwd = '/repo'
const config = { cwd, model: 'sonnet', effort: null, profile: 'read-only' }
const line = (data: unknown) => JSON.stringify(data) + '\n'
const request = v.parse(nativeStart, { sessionId, runId: 'one', config, prompt: 'Text\n--model other', references: [] })

function setup(
  turn: Print = async (_args, _options, stdout) => {
    const stream = line(init) + line(delta) + JSON.stringify(result)
    stdout(stream.slice(0, 12))
    stdout(stream.slice(12))
    return exit
  },
  owners?: CheckoutOwners
) {
  let account: unknown = auth
  const cli = { version: '2.1.346', help, sealed: false }
  const print = vi.fn<Print>(async (args, options, stdout) => {
    if (probe(args, stdout, cli.version, cli.help + (cli.sealed ? ' --no-session-persistence' : '')))
      return { exitCode: 0, stderr: '' }
    if (!args.includes('auth')) return turn(args, options, stdout)
    stdout(JSON.stringify(account))
    return exit
  })
  const policy = { available: vi.fn(async () => true), permissions: async () => ({}) }
  const provider = nativeClaudeProvider(
    {
      id: 'linux',
      printClaude: print,
      claudeDir: () => '',
      managedSettingsDir: () => '',
      shellVariables: async () => ({})
    },
    policy,
    undefined,
    owners,
    undefined,
    // Eine andere Version oder Hilfe heißt: Das Programm wurde ausgetauscht (cli-aufrufe/49).
    cliCallsOver(print, () => JSON.stringify(cli))
  )
  const events: NativeEvent[] = []
  const emit = (event: NativeEvent) => events.push(v.parse(nativeEvent, event))
  async function connect() {
    const connected = await provider.connection()
    if (connected.state !== 'ready') throw new Error()
    const input = v.parse(nativeOpen, { sessionId, accountId: connected.accountId, cwd })
    expect(await provider.open(input, emit)).toMatchObject({
      value: { sessionId, providerId: 'claude', threadId: sessionId }
    })
    return input
  }
  return {
    provider,
    cli,
    connect,
    policy,
    print,
    events,
    emit,
    account: (value: unknown) => {
      account = value
    }
  }
}
import {chat} from '../../sessions/device-chat'
import {setup as codex, config as codexCfg, open as codexOpen,bound} from '../codex/test-server'
import {nativeSteer} from '@src/shared/sessions/native-provider'
import {fakeOllamaApi} from '@tests/fakes/ollama-api'
import {fakeToolRegistry} from '@tests/fakes/local-tools'
import {ollamaProvider} from '@src/main/adapters/ollama/provider'
import {chatLines} from '@tests/fakes/ollama-server'

const prompts=['Kontrolle','/','/help','/compact','/befehl Probe']
for(const prompt of prompts) {
  it('Tor '+prompt,async()=>{
    const {connection,phone,provider,start,finish}=await chat()
    const send=(op:string,sequence:number)=>connection.call(op,{session:'s',sequence,prompt})
    expect(await send('sessions.send',(await phone.read())!.sequence)).toHaveProperty('ok',true)
    expect(start.mock.calls[0]![0].prompt).toEqual(prompt)
    provider.steer=vi.fn(async()=>({value:true as const}))
    expect(await send('sessions.steer',(await phone.read())!.sequence)).toHaveProperty('ok',true)
    expect(provider.steer).toHaveBeenCalledWith(expect.objectContaining({text:prompt}))
    finish()
  })
  for(const profile of ['read-only','approval']) {
    it('Claude '+profile+' '+prompt,async()=>{
      const {provider,connect,print,events}=setup()
      await connect()
      expect(await provider.start({...request,prompt,config:{...request.config,profile}})).toEqual({value:true})
      await vi.waitFor(()=>expect(events.map(e=>e.kind)).toContain('completed'))
      const turns=print.mock.calls.filter(([args])=>args.includes('-p'))
      expect(turns).toHaveLength(1)
      const [args,options]=turns[0]!
      expect(args).toContain('--disable-slash-commands')
      expect(args[args.indexOf('--setting-sources')+1]).toBe('')
      expect(args).not.toContain(prompt)
      expect(JSON.parse(options.stdin)).toMatchObject({type:'user',message:{content:[{type:'text',text:prompt}]}})
      provider.dispose()
    })
    it('Codex '+profile+' '+prompt,async()=>{
      const {provider,emit,latest}=codex(true)
      await provider.open(codexOpen,emit)
      const ids={sessionId:codexOpen.sessionId,runId:'one'}
      expect(await provider.start(v.parse(nativeStart,{...ids,prompt,references:[],config:{...codexCfg,profile}}))).toEqual({value:true})
      expect(await provider.steer?.(v.parse(nativeSteer,{...ids,text:prompt}))).toEqual({value:true})
      for(const method of ['turn/start','turn/steer']){
        const sent=latest().sent.filter(m=>m.method===method)
        expect(sent).toHaveLength(1)
        expect(sent[0]).toMatchObject({params:{input:[{type:'text',text:prompt}]}})
      }
      latest().send('turn/completed',{...bound,turn:{id:'turn',status:'completed'}})
      await provider.close(codexOpen.sessionId)
    })
    it('Ollama '+profile+' '+prompt,async()=>{
      const sent=[];const api=fakeOllamaApi({script:request=>{sent.push(request);return {lines:chatLines({text:['Antwort']})}}})
      const send=vi.spyOn(api,'chat')
      const {instance,dispose}=ollamaProvider({api,installed:async()=>true,chat:{store:{write:async()=>true},files:{readText:async()=>({reason:'missing'})},tools:async()=>fakeToolRegistry().registry,contextLength:()=>8192}})
      const events=[]
      const native=instance.native!
      expect(await native.open(v.parse(nativeOpen,{sessionId,cwd,accountId:'local'}),event=>events.push(event))).toHaveProperty('value')
      expect(await native.start(v.parse(nativeStart,{sessionId,runId:'one',prompt,references:[],config:{cwd,profile,effort:null,model:'qwen3:1.7b'}}))).toEqual({value:true})
      await vi.waitFor(()=>expect(events.map(e=>e.kind)).toContain('completed'))
      expect(send).toHaveBeenCalledOnce()
      const body=sent[0]
      expect(body.messages.at(-1)).toMatchObject({role:'user',content:prompt})
      await dispose()
    })
  }
}
