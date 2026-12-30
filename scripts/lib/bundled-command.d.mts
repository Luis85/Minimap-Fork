/** Bündelt `input`, ruft darin die Funktion `name` mit den Argumenten und dem Arbeitsordner auf und gibt ihr Ergebnis aus. */
export function runBundled(input: string, name: string): Promise<void>

/** Bündelt `input` und lädt sie; `undefined`, wenn die Pakete des Projekts fehlen. */
export function loadBundled(input: string): Promise<Record<string, (...args: never[]) => unknown> | undefined>
