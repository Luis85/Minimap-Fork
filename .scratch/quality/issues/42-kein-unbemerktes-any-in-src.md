# 42: Kein unbemerktes `any` im App-Code

**What to build:** Die 108 Stellen in `src`, an denen `any` aus Bibliotheken oder `JSON.parse` weiterfließt, sind geprüft oder eng typisiert. Danach sind die fünf Regeln Fehler.

**Type:** task

**Blocked by:** 41

**Status:** needs-triage

Stand 1. Januar 2027: `no-unsafe-assignment` 56, `no-unsafe-argument` 20, `no-unsafe-return` 15, `no-unsafe-member-access` 14, `no-unsafe-call` 3. Die Stellen nennt `npm run lint:liste`.

## Abnahmekriterien

- [ ] Die fünf Regeln `typescript/no-unsafe-*` ohne `no-unsafe-type-assertion` melden in `src/**/*.ts` nichts mehr und stehen dort als Fehler in `.oxlintrc.json`.
  - Prüfung: standard · oxlint in der CI · manual
- [ ] Daten von außen prüft ein Schema; kein neues `as` und keine neue Unterdrückung ersetzt die Prüfung.
  - Prüfung: review · Diff · manual

## Comments
