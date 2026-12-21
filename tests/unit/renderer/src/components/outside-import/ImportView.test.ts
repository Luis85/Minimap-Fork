import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import ImportView from '@src/renderer/src/components/outside-import/ImportView.vue'
import { defaultImportOptions } from '@src/shared/outside-import'
it('wendet ein Profil ohne Quellfreigabe an und speichert das geänderte Ziel', async () => {
  const options = { ...defaultImportOptions(), target: 'material' }
  const profile = { id: 'a', name: 'Test', global: true, options }
  const saveProfile = vi.fn().mockResolvedValue({ value: true })
  const { wrapper } = mountWithApp(ImportView, {
    api: {
      outsideImport: {
        state: async () => ({ value: { budget: 2000000000, profiles: [profile], runs: [] } }),
        saveProfile
      }
    }
  })
  await flushPromises()
  await wrapper.get('[data-import="profile"]').setValue('a')
  expect(wrapper.get('[data-import="preview"]').attributes('disabled')).toBeDefined()
  await wrapper.get('[data-import="target"]').setValue('fotos')
  await wrapper.get('[data-import="save"]').trigger('click')
  expect(saveProfile).toHaveBeenCalledWith({ ...profile, options: { ...options, target: 'fotos' } })
  wrapper.unmount()
})
