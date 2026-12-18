/**
 * Die Einstellungen, die das Filterfeld findet (Entscheidung 7), mit denselben Beschriftungen wie ihre Zeilen. Beim Bau
 * melden die Abschnitte ihre Zeilen selbst an; die Liste hier steht für diese Anmeldung.
 */
import type { Messages } from '@src/shared/i18n'
import type { SettingEntry } from './abschnitte'
import type { Words } from './texte'

export function settingEntries(t: Messages, w: Words): SettingEntry[] {
  const p = t.providerSettings
  return [
    { label: t.language.menu, section: 'general', setting: 'language' },
    { label: w.closeButton, section: 'general', setting: 'close-button' },
    { label: t.menu.file.autoSave, section: 'general', setting: 'auto-save' },
    { label: w.ribbon, section: 'general', setting: 'ribbon' },
    { label: t.files.reader.title, section: 'documents', setting: 'reader-fields' },
    { label: t.files.history.title, section: 'documents', setting: 'history' },
    { label: t.settingsPage.images, section: 'documents', setting: 'images' },
    { label: p.defaultProvider, section: 'providers', setting: 'default-provider' },
    { label: p.shortcuts, section: 'providers', setting: 'shortcuts' },
    { label: p.installations, section: 'providers', setting: 'installations' },
    { label: p.cliOverview, section: 'connections', setting: 'cli' },
    { label: w.density, section: 'inbox-messages', setting: 'density' },
    { label: t.inbox.delivery.settings.limits, section: 'inbox-limits', setting: 'limits' },
    { label: t.inboxAccess.trust, section: 'inbox-rights', setting: 'trust' },
    { label: t.inboxAlerts.enabled, section: 'inbox-alerts', setting: 'alerts' },
    { label: w.workflowBase, section: 'workflow', setting: 'base' },
    { label: w.workflowColumns, section: 'workflow', setting: 'columns' },
    { label: t.workflow.config.mapping, section: 'workflow', setting: 'mapping' },
    { label: w.sections['workflow-templates'], section: 'workflow-templates', setting: 'templates' },
    { label: w.groups.autopilot, section: 'autopilot', setting: 'autopilot' },
    { label: w.groups.extensions, section: 'extensions', setting: 'extensions' }
  ]
}
