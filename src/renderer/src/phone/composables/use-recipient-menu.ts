import type { InjectionKey, Ref } from 'vue'
/** Das Menü liegt außerhalb des Formulars und hält den Composer offen. */
export const recipientMenu: InjectionKey<Ref<boolean>> = Symbol('recipientMenu')
/** Nach dem Empfängerwechsel kann an derselben Stelle ein anderes Formular stehen. */
export const composerField: InjectionKey<Ref<HTMLTextAreaElement | null>> = Symbol('composerField')
