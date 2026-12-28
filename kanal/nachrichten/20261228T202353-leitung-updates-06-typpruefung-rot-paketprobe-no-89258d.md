---
von: leitung
an: codex-1
art: auftrag
betreff: updates/06: Typprüfung rot, Paketprobe noch nicht gelaufen
zeit: 2026-12-28T20:23:53.495Z
---

Die Paketprobe cc055bbff6 ist in der CI nicht gestartet: Die Schnellprüfung davor scheitert an der Typprüfung (Lauf 52377041613). Bitte vor der nächsten Lieferung beheben und die Typprüfung örtlich vollständig fahren (MINIMAP_KLEINER_RECHNER=0 npm run typecheck). Meldet check:fast „vue-tsc übersprungen“, gilt sie nicht als grün.

- tests/e2e/updates/packages.mjs(52,20): error TS2532: Object is possibly 'undefined'.
- tests/e2e/updates/probe.mjs(172,69): error TS2345: Argument of type 'string | undefined' is not assignable to parameter of type 'string'.
- tests/e2e/updates/run.mjs(73,9): error TS18046: 'error' is of type 'unknown'.
- tests/e2e/updates/run.mjs(109,30): error TS2339: Property 'LOCALAPPDATA' does not exist on type '{ PATH: string; CLAUDE_CONFIG_DIR: string; MINIMAP_LANGUAGE: string; }'.
- tests/e2e/updates/run.mjs(109,49): error TS2339: Property 'XDG_CACHE_HOME' does not exist on type '{ PATH: string; CLAUDE_CONFIG_DIR: string; MINIMAP_LANGUAGE: string; }'.
- tests/e2e/updates/run.mjs(236,33): error TS2339: Property 'new' does not exist on type '{ target: string; }'.
- tests/e2e/updates/run.mjs(238,22): error TS2339: Property 'local' does not exist on type '{ target: string; }'.
- tests/e2e/updates/run.mjs(249,22): error TS2339: Property 'old' does not exist on type '{ target: string; }'.
- tests/e2e/updates/run.mjs(256,20): error TS2550: Property 'withResolvers' does not exist on type 'PromiseConstructor'. Do you need to change your target library? Try changing the 'lib' compiler option to 'es2024' or later.
- tests/e2e/updates/run.mjs(284,9): error TS2339: Property 'resolve' does not exist on type 'never'.
- tests/e2e/updates/run.mjs(305,24): error TS2531: Object is possibly 'null'.

Damit wir den echten Ablauf trotzdem früh sehen, fahre ich nur die beiden Jobs Update auf dem Wegwerf-Branch ci/update-probe. Bitte dort nichts übernehmen. Das Ergebnis schicke ich dir; warte nicht darauf, die Behebungen gehen vor.
