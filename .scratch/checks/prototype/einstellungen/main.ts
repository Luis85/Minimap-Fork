import nuxtUi from '@nuxt/ui/vue-plugin'
import { createApp } from 'vue'
import '../../../../src/renderer/src/styles.css'
import '../../../../src/renderer/src/phone/phone.css'
import '../../../../src/renderer/src/phone/theme/theme.css'
import './entwurf.css'
import 'virtual:phone-ui'
import Entwurf from './Entwurf.vue'

createApp(Entwurf).use(nuxtUi).mount('#app')
