/** Warum eine Änderung auf dem Handy ohne Inhalt dasteht (agenten-zugriff/73), und was ältere Gegenseiten davon lesen. */
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import * as v from 'valibot'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import ApprovalBox from '@src/renderer/src/phone/components/sessions/ApprovalBox.vue'
import { remoteView, type RemoteRequest } from '@src/shared/remote'

const request = { requestId: '1', actionId: 'a', runId: 'r', kind: 'file', subject: '.env', canApprove: false } as const
const shown = (more: Partial<RemoteRequest>) =>
  mount(ApprovalBox, {
    props: { request: { ...request, ...more }, inert: false, pressed: undefined, allowable: true, interruptible: false }
  }).find('.held')
const seen = (requests: object[]) =>
  v.parse(remoteView, {
    sequence: 1,
    status: 'needs-you',
    history: { entries: [], from: 0 },
    writable: false,
    requests
  }).requests![0]!

enableAutoUnmount(afterEach)
afterEach(() => setLanguage('de'))

it('sagt bei einer Datei mit Zugangsdaten, warum der Inhalt fehlt und was zu tun ist', () => {
  const held = { reason: 'credential-file', files: ['.env'] } satisfies RemoteRequest['held']
  expect(shown({ held }).text()).toBe(
    'Inhalt nicht angezeigt: Datei mit Zugangsdaten. Am Rechner prüfen und freigeben.'
  )
  setLanguage('en')
  expect(shown({ held }).text()).toBe('Content not shown: file with credentials. Review and approve on the PC.')
})

it('nennt bei mehreren Dateien die, die sperren', () => {
  const subject = 'a.ts\nsub/.env\nprod.key'
  expect(shown({ subject, held: { reason: 'credential-file', files: ['sub/.env'] } }).text()).toContain(
    'Datei mit Zugangsdaten (sub/.env).'
  )
  expect(shown({ subject, held: { reason: 'credential-file', files: ['sub/.env', 'prod.key'] } }).text()).toContain(
    'Dateien mit Zugangsdaten (sub/.env, prod.key).'
  )
})

it('sagt es auch, wenn die Dateien nicht feststehen; sonst steht nichts da', () => {
  expect(shown({ held: { reason: 'unclear-files', files: [] } }).text()).toBe(
    'Inhalt nicht angezeigt: Betroffene Dateien unklar. Am Rechner prüfen und freigeben.'
  )
  expect(shown({}).exists()).toBe(false)
})

it('liest die Anfrage eines älteren Rechners ohne Grund und die eines neueren mit einem fremden', () => {
  expect(seen([request])).toEqual(request)
  expect(seen([{ ...request, held: { reason: 'neuer-grund', files: [] } }])).toMatchObject(request)
  expect(seen([{ ...request, held: { reason: 'neuer-grund', files: [] } }]).held).toBeUndefined()
})
