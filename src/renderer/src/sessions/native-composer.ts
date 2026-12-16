import type { Messages } from '../../../shared/i18n'

/**
 * Die Beschriftungen der Eingabe einer nativen Session (aus NativeComposer.vue gezogen,
 * technik/249): im Plan-Modus „Plan erstellen“ und sein Platzhalter; kann der Anbieter Skills,
 * nennt „Hinzufügen“ Dateien und Skills, sonst nur Dateien mit ihrem Zeichen `@`.
 */
export function composerTexts(state: { planning: boolean; skills: boolean }, words: Messages) {
  const references = words.nativeReferences
  const placeholder = state.skills ? words.nativeChat.withSkills : words.nativeChat.placeholder
  return {
    send: state.planning ? words.nativePlan.create : words.nativeChat.send,
    add: state.skills ? references.addBoth : references.add,
    addTitle: state.skills ? references.addBoth : references.files + ' (@)',
    placeholder: state.planning ? words.nativePlan.mode : placeholder
  }
}
