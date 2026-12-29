/**
 * Clickdummy zum Zielbild von Remote Control (#386): alle Ansichten der Sitemap mit echten Nuxt-UI-Komponenten und
 * erfundenen Daten. Kein Netz, kein Rechner, kein Agent. Gebaut mit `build.mjs`, siehe README.
 */
import { createApp } from 'vue'
// @ts-ignore Liegt nur im Installationsordner des Clickdummys (README), nicht in package.json.
import { addCollection } from '@iconify/vue'
// @ts-expect-error Erzeugt build.mjs.
import collection from 'virtual:icons'
// @ts-ignore Liegt nur im Installationsordner des Clickdummys (README), nicht in package.json.
import ui from '@nuxt/ui/vue-plugin'
import Prototype from './Prototype.vue'
import './theme.css'

addCollection(collection)
createApp(Prototype).use(ui).mount('#app')
