/** Der Prüfplan unter einem Kriterium (verified-delivery/16): der Knopf, der ihn anlegt. */
import { expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { entryPath } from '@src/shared/brands'
import CriterionPlan from '@src/renderer/src/components/workflow/CriterionPlan.vue'

it('„Prüfung planen“ ist ein Textknopf des Designsystems, nicht der graue des Browsers (REL-152)', () => {
  const { wrapper } = mountWithApp(CriterionPlan, {
    props: {
      path: entryPath('.scratch/a/issues/01-a.md'),
      criterion: { checked: false, label: 'Öffnen' },
      index: 0,
      readOnly: false,
      busy: false
    }
  })
  expect(wrapper.get('.check-plan > button').classes()).toContain('text-button')
  wrapper.unmount()
})
