/**
 * Einstieg der Handyseite von Remote Control (remote-control/03): ein eigenes Bündel (vite.config.phone.ts), das der
 * lokale HTTPS-Server ausliefert. Es nutzt Tokens, Texte und Komponenten der App, aber weder Stores noch `api.*`.
 */
import { createApp } from 'vue'
import { currentLanguage, setLanguage } from '../composables/use-i18n'
import { remoteText } from '../../../shared/i18n/remote'
import { connectionKey, createConnection } from './composables/use-connection'
import { createNotifications, notificationsKey } from './composables/use-notifications'
import PhoneApp from './PhoneApp.vue'
import '../styles.css'
import '../sessions/status.css'
import './phone.css'

const { lang, dataset } = document.documentElement
setLanguage(lang === 'en' ? 'en' : 'de')
const connection = createConnection(dataset['scope'] ?? '')
const notifications = createNotifications(() => remoteText(currentLanguage()).notification)
void notifications.register()
// Der Einmalcode aus dem QR-Code steht nur im Hash; er bleibt nicht in der Adresse und im Verlauf stehen.
const invitation = location.hash.slice(1)
history.replaceState(null, '', '/')
void connection.start(invitation)
createApp(PhoneApp).provide(connectionKey, connection).provide(notificationsKey, notifications).mount('#app')
