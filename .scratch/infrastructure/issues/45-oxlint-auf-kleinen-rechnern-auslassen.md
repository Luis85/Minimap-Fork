# 45: oxlint auf kleinen Rechnern auslassen

**What to build:** `check:push` und `check:fast` starten auf einem kleinen Rechner kein oxlint mehr, sagen das und überlassen es der CI.

**Type:** bug

**Status:** ready-for-agent

Verwandt: testarchitektur/101 (kleine Rechner lassen Typprüfungen aus), 44

## Anlass

Am 30.12.2026 ging auf einem Rechner mit 8 GB dreimal der Speicher aus, jedes Mal durch `tsgolint`, den typbewussten Teil von oxlint. Beim letzten Mal war er auf 5,2 GB gewachsen. Der laufende Server stand dabei zwölfmal still, bis 5,5 s. Eine Sperre zwischen den Sessions hilft nicht, denn ein einzelner Lauf ist schon zu groß.

**Nutzen:** Wer neben der laufenden App entwickelt, bringt sie mit den üblichen Prüfungen nicht mehr zum Stehen.

**Entscheidung des Nutzers, 30.12.2026:** auf kleinen Rechnern abschalten, die CI prüft es.

**Preis:** Ein Fund von oxlint zeigt sich dort erst nach dem Push.

## Abnahmekriterien

- [ ] Auf einem kleinen Rechner lassen `check:push` und `check:fast` nur den Schritt oxlint zusätzlich aus; die Ausgabe nennt ihn als übersprungen.
  - Prüfung: standard · `tests/unit/scripts/check-push.test.ts`, `tests/unit/scripts/parallel-steps.test.ts`
- [ ] In der CI und auf größeren Rechnern läuft oxlint wie bisher.
  - Prüfung: standard · dieselben Tests, `Schnellprüfung` im Pull Request
- [ ] `npm run werkbank` und die Anleitungen sagen, dass man oxlint dort nicht von Hand über alles startet.
  - Prüfung: standard · `tests/unit/scripts/werkbank.test.ts`, `AGENTS.md`, `docs/howto/entwicklungsbefehle.md`

## Comments

- 30.12.2026, Umsetzung: `npm run lint` und `npm run check` starten oxlint weiterhin auf jedem Rechner. Wer sie von Hand aufruft, füllt den Speicher noch immer; davor schützen nur der Hinweis und bei `npm run check` die Speichergrenze.
- 30.12.2026, unabhängiges Gegenlesen (eigener Agent, nur lesend): oxlint fällt nur auf kleinen Rechnern weg, in der CI nie. Behoben: eine leere Zeile „bestanden“ in `check:fast`, fehlende Typen der Skripte, `npm run werkbank` überging `MINIMAP_KLEINER_RECHNER`, zwei Anleitungen verlangten dort noch `npm run lint`.
- **Grenze:** Ein gepushter Branch ohne Pull Request bekommt keinen CI-Lauf. „Prüft die CI“ gilt also erst mit Pull Request, ein Entwurf genügt.
