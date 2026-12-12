import { Notification } from 'electron'
import { messages } from '../../../shared/i18n/current'

// Bewusst nur ein Zähler. Die Plattform kann den vollständigen Text auf dem Sperrbildschirm zeigen.
export function notifyInbox(count: number) {
  try {
    if (!Notification.isSupported()) return
    const text = messages().inboxAlerts
    new Notification({ title: text.title, body: text.count(count), silent: true }).show()
  } catch {
    // Die Inbox bleibt bei gesperrten Systemhinweisen vollständig nutzbar.
  }
}
