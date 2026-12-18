import { describe, expect, it } from 'vitest'
import NewSessionWorkContexts from '@src/renderer/src/components/dialogs/NewSessionWorkContexts.vue'
import { mountWithApp } from '@tests/unit/mount'

// Arbeitsstand-Zugang im Dialog „Neue Session“ (M15, Ticket 69).

describe('Arbeitsstand-Zugang beim Start (Ticket 69)', () => {
  it('bietet die Wahl nur für Claude an und meldet sie als Wert', async () => {
    const { wrapper } = mountWithApp(NewSessionWorkContexts, {
      props: { providerId: 'claude', disabled: false, modelValue: undefined }
    })
    expect(wrapper.text()).toBe('Arbeitsstand-Zugang')
    await wrapper.find('input').setValue(true)
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
    await wrapper.setProps({ providerId: 'gemini' })
    expect(wrapper.find('input').exists()).toBe(false)
  })
})
