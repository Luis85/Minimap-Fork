import { describe, expect, it } from 'vitest'
import { sources } from './quellen'
import { remoteBoundary } from './remote-control-grenze'

describe('Die Fernsteuerung erreicht die Fachdienste nur über das Tor (agenten-zugriff/61)', () => {
  it('prüft beide Ordner und die Übergabe aus dem Zusammenbau', () => {
    expect(remoteBoundary(sources)).toEqual([])
  })

  function findings(text: string, file = 'src/main/remote-control/probe.ts') {
    return remoteBoundary([{ file, text }]).filter((line) => line.startsWith(file + ' → '))
  }
  it('erlaubt nur dem Port den Fehlertyp des Speicherns', () => {
    const file = 'src/main/ports/remote-control.ts'
    const allowed = "import type { WriteFailure } from './write-failure'"
    expect(findings(allowed, file)).toEqual([])
    expect(findings(allowed.replace('./write-failure', '../ports/write-failure'))).toHaveLength(1)
    expect(findings(allowed.replace('type ', ''), file)).toHaveLength(1)
    expect(findings(allowed.replace('WriteFailure', 'Sessions'), file)).toHaveLength(1)
  })
  it.each([
    ['sessions', 'Sessions'],
    ['terminal', 'Terminals'],
    ['worktrees', 'Worktrees'],
    ['pull-requests', 'PullRequests']
  ])('weist %s als Wert, Typ und übergebenen Dienst zurück', (path, service) => {
    expect(findings(`import { ${service} } from '../${path}'`)).toHaveLength(1)
    expect(
      findings(`import type { ${service} } from '../../${path}'`, 'src/main/adapters/remote-control/probe.ts')
    ).toHaveLength(1)
    expect(findings(`interface RemoteSources { extra: ${service} }`)).toHaveLength(1)
    expect(findings(`type RemoteSources = { devices?: ${service} | undefined }`)).toHaveLength(1)
  })
  it.each([
    "export type {Sessions} from '@src/main/sessions'",
    "type S = import('../sessions').Sessions",
    "const service = import('../sessions')",
    "const service = require('../sessions')",
    'interface RemoteSources extends Sessions {}',
    'type RemoteSources = Sources & Sessions',
    'interface DeviceAdmin { sessions: Sessions }',
    'interface ShareGate { connect(): Sessions }',
    'function remoteShares(sources?: RemoteSources, sessions?: Sessions){}',
    'function serveRemote(chat: Sessions){}'
  ])('findet auch %s', (text) => {
    expect(findings(text)).toHaveLength(1)
  })
  it('erlaubt die Ausnahmen nur für den benannten Import an seiner Stelle', () => {
    const file = 'src/main/adapters/remote-control/pairing.ts'
    const allowed = "import {sha256OfText} from '../node-hash'"
    expect(findings(allowed, file)).toEqual([])
    expect(findings(allowed, 'src/main/adapters/remote-control/stream.ts')).toHaveLength(1)
    expect(findings("import {other} from '../node-hash'", file)).toHaveLength(1)
    expect(findings("import * as hash from '../node-hash'", file)).toHaveLength(1)
  })
  it('erlaubt die Ports und die Übergabe des Tors', () => {
    expect(
      findings(`
      import type {RemoteChat} from '../ports/remote-control'
      interface ShareGate {connect(current:()=>boolean):RemoteChat;keepWatching():Disposable}
      interface RemoteSources {gate:ShareGate}
      function remoteShares(sources?:RemoteSources){}
    `)
    ).toEqual([])
  })
})
