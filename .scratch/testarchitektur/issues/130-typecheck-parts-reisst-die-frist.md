# 130: Test der Typprüfungsteile reißt auf langsamen Rechnern die Frist

**What to build:** Die Tests zu den Teilen der Typprüfung scheitern nicht mehr allein daran, dass der Rechner gerade langsam ist.

**Type:** bug

**Status:** ready-for-agent

## Befund

- `typecheck-parts.test.ts:101`, „hat .d.ts, die sich nicht widersprechen“, riss in der CI die Grenze von 60 s (Stand `c716934794`, auch `706a4730e9`). Kein Typfehler.
- Örtlich dauerte der Fall einmal 51 s und unter Last 88 s. Auch `:236`, `:251` und drei Fälle in `typecheck-vue.test.ts` rissen dort ihre 15 s.

Der Test liest echte Deklarationen des ganzen Projekts und wächst mit ihm.

## Abnahmekriterien

- [ ] Der Fall braucht auf dem Rechner der CI höchstens die halbe Frist, gemessen in drei Läufen. Die Frist anzuheben allein genügt nicht.
  - Prüfung: standard · CI-Lauf
- [ ] Widersprüchliche Deklarationen fallen weiter auf.
  - Prüfung: critical · Test mit einem absichtlichen Widerspruch

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Gehört zu 111.
