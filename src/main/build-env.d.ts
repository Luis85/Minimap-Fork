/**
 * Was Vite beim Bauen des Hauptprozesses für `import.meta.env` einsetzt, im ausgelieferten Build `DEV` als `false`; Form wie in
 * `vite/client`. Globale Typen stehen nur in einer `.d.ts`, damit jeder Teil der Typprüfung sie sieht (testarchitektur/110);
 * das Projekt der Oberfläche nennt sie eigens, denn `tests/support/route-harness.ts` lädt dort den Router.
 */
interface ImportMetaEnv {
  DEV: boolean
  MODE: string
  /** Nur im E2E-Build gesetzt, auf `log` (tests/e2e/build/electron.vite.config.ts). */
  MINIMAP_CHECK_OUTGOING?: string | undefined
  /** Nur im E2E-Build gesetzt, auf `on` (tests/e2e/build/electron.vite.config.ts). */
  MINIMAP_E2E_SEAMS?: string | undefined
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
