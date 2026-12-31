import type { InjectionKey, Ref } from 'vue'
/** Das Menü liegt außerhalb des Formulars und hält den Composer offen. */
export const recipientMenu: InjectionKey<Ref<boolean>> = Symbol('recipientMenu')
