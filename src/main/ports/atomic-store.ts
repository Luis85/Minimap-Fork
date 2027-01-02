/** Ein fachlicher Bestand. Eine Änderung arbeitet synchron auf einer privaten Kopie.
 * undefined bricht ohne Schreiben ab. Der Adapter bestätigt erst nach erfolgreichem Ersetzen. */
export interface AtomicStore<T, ExtraFailure extends string = never> {
  read(): { value: T | undefined } | { reason: 'unavailable' | 'corrupt' | ExtraFailure }
  change(
    apply: (current: T | undefined) => T | undefined
  ): 'saved' | 'unchanged' | 'unavailable' | 'corrupt' | ExtraFailure
}
