/**
 * Clickdummy zum Zielbild von Remote Control (#386): alle Ansichten der Sitemap mit echten Nuxt-UI-Komponenten und
 * erfundenen Daten. Kein Netz, kein Rechner, kein Agent. Gebaut mit `build.mjs`, siehe README.
 */
import { createApp } from 'vue'
// @ts-expect-error Liegt nur im ignorierten Ordner des Prototyps (README).
import { addCollection } from '@iconify/vue'
// @ts-expect-error Erzeugt build.mjs.
import collection from 'virtual:icons'
// @ts-expect-error Liegt nur im ignorierten Ordner des Prototyps (README).
import ui from '@nuxt/ui/vue-plugin'
import { logo } from './brand'
import Prototype from './Prototype.vue'
import './theme.css'

const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? document.createElement('link')
icon.rel = 'icon'
icon.href = logo
if (!icon.isConnected) document.head.append(icon)
addCollection(collection)
createApp(Prototype).use(ui).mount('#app')
