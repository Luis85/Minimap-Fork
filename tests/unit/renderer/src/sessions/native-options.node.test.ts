import { describe, expect, it } from 'vitest'
import { m } from '@src/renderer/src/composables/use-i18n'
import { accessOf, canApprove, permissionItems, selectModel } from '@src/renderer/src/sessions/native-options'
import { permittedNativeProfiles, type NativeCapabilities } from '@src/shared/sessions/native-provider'

const model = { id: 'g2', efforts: ['low', 'high'], defaultEffort: 'high' }
it('trennt eine deaktivierte Shell von einer nicht bestätigten Freigabe', () => {
  const data: NativeCapabilities = {
    version: '1',
    profiles: ['read-only', 'approval', 'workspace'],
    models: [model],
    features: {
      stream: 'confirmed',
      sandbox: 'confirmed',
      'file-approval': 'confirmed',
      'command-approval': 'unsupported'
    }
  }
  expect(permittedNativeProfiles(data)).toEqual(['read-only', 'approval'])
  data.features['command-approval'] = 'unconfirmed'
  expect(permittedNativeProfiles(data)).toEqual(['read-only'])
  data.features['workspace-write'] = 'confirmed'
  expect(permittedNativeProfiles(data)).toEqual(['read-only', 'workspace'])
  data.features.sandbox = 'unconfirmed'
  expect(permittedNativeProfiles(data)).toEqual([])
  data.features['no-tools'] = 'confirmed'
  expect(permittedNativeProfiles(data)).toEqual(['read-only'])
  data.features.stream = 'unsupported'
  expect(permittedNativeProfiles(data)).toEqual([])
})
it.each([
  ['low', 'high', 'low', false],
  ['medium', 'high', 'high', true],
  ['medium', null, null, true],
  [null, null, null, false]
] as const)('wechselt von %s auf die bestätigte Stufe %s', (effort, defaultEffort, expected, adjusted) => {
  expect(selectModel({ ...model, defaultEffort }, effort)).toEqual({ model: 'g2', effort: expected, adjusted })
})
it('sperrt Freigaben ohne bestätigte Grenzen und getrennte Anfragen', () => {
  const data = {
    version: '1',
    profiles: ['approval' as const],
    models: [model],
    features: { stream: 'confirmed' as const, sandbox: 'confirmed' as const, 'file-approval': 'confirmed' as const }
  }
  expect(canApprove(data)).toBe(false)
  expect(canApprove({ ...data, features: { ...data.features, 'command-approval': 'confirmed' } })).toBe(true)
})

describe('Zugriff einer nativen Session (technik/249)', () => {
  const options = { model: 'm', effort: null, profile: 'approval' as const }

  it('zeigt beim Planen den Plan, sonst den der laufenden Session oder des Entwurfs; Freigabe mit Befehlen heißt shell', () => {
    expect(accessOf(true, undefined, options)).toBe('plan')
    expect(accessOf(false, undefined, options)).toBe('approval')
    expect(accessOf(false, undefined, { ...options, shell: true })).toBe('shell')
    expect(accessOf(false, { ...options, profile: 'read-only' }, options)).toBe('read-only')
  })

  it('bietet Lesen, Planen und Freigabe; Befehle und Arbeitsbereich nur, wenn der Anbieter sie kann', () => {
    const words = m().nativeOptions
    const plain = permissionItems({
      profiles: ['read-only'],
      approval: false,
      commands: false,
      planAvailable: false,
      planReserved: false
    })
    expect(plain.map(({ key }) => key)).toEqual(['read-only', 'plan', 'approval'])
    expect(plain.find(({ key }) => key === 'plan')).toMatchObject({
      disabled: true,
      detail: m().nativePlan.explanation
    })
    expect(plain.find(({ key }) => key === 'approval')).toMatchObject({
      label: words.profiles.approval,
      disabled: true
    })
    const full = permissionItems({
      profiles: ['read-only', 'approval', 'workspace'],
      approval: true,
      commands: true,
      planAvailable: true,
      planReserved: true
    })
    expect(full.map(({ key }) => key)).toEqual(['read-only', 'plan', 'approval', 'shell', 'workspace'])
    expect(full.find(({ key }) => key === 'plan')).toMatchObject({ disabled: false, detail: m().nativePlan.reserved })
    expect(full.find(({ key }) => key === 'approval')).toMatchObject({ label: words.fileApproval, disabled: false })
  })
})
