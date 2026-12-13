import { expect, it } from 'vitest'
import { selectModel, canApprove } from '@src/renderer/src/sessions/native-options'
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
