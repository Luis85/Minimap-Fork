import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import PrExcerpt from '@src/renderer/src/components/pull-requests/PrExcerpt.vue'

it('zitiert aus einer umbenannten Datei mit beiden Namen (agenten-zugriff/73)', async () => {
  const diff = 'diff --git a/.env b/app.txt\n--- a/.env\n+++ b/app.txt\n@@ -1 +1 @@\n-alt\n+neu'
  const wrapper = mount(PrExcerpt, { props: { diff, modelValue: '' } })
  const field = wrapper.get('textarea')
  field.element.setSelectionRange(diff.indexOf('-alt'), diff.length)
  await field.trigger('select')
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('update:modelValue')).toEqual([['--- a/.env\n+++ b/app.txt · 5\n-alt\n+neu']])
})
