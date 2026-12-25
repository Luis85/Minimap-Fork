/** Die Einträge im Menü eines Skills, gleich in der Übersicht und im Editor (D5, D10). */
import type { MenuItem } from '@src/renderer/src/menus/menu-items'
import type { Skill } from './daten'
import type { useModel } from './modell'

export function skillMenu(skill: Skill, model: ReturnType<typeof useModel>): MenuItem[] {
  const ask = (kind: 'rename' | 'duplicate' | 'delete' | 'detach') => () => {
    model.dialog.value = { kind, id: skill.id }
  }
  const duplicate: MenuItem = { id: 'skill-duplicate', label: 'Duplizieren …', run: ask('duplicate') }
  if (skill.place === 'personal') return [duplicate]
  if (skill.place === 'workflow')
    return [
      { id: 'skill-workflow', label: 'Workflow öffnen', run: () => undefined },
      { id: 'skill-detach', label: 'Vom Workflow lösen …', run: ask('detach') }
    ]
  return [
    { id: 'skill-rename', label: 'Umbenennen …', run: ask('rename') },
    duplicate,
    { id: 'skill-explorer', label: 'Im Explorer zeigen', run: () => undefined },
    { id: 'skill-delete', label: 'Löschen …', run: ask('delete'), danger: true, separated: true }
  ]
}
