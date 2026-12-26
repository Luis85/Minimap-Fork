---
stage: verify
---

# 214: Ein Pull Request öffnet aus Git, GitHub kommt nach

**What to build:** Beim Öffnen eines Pull Requests stehen Beschreibung, Tickets und Änderungen aus Git sofort da; Prüfungen und Diskussion von GitHub laden einzeln nach.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-017 · Verwandt: 12, 32, 33, 213 (Liste)

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Anforderung A6, Entscheidung 29 („GitHub obendrauf“)

## Anlass

Der Nutzer am 26.12.2026: Die Seiten für Backlog und Pull Requests sind „gefühlt zu abhängig von ihren integrationen“.

**Nutzen:** Ein langsames oder nicht erreichbares GitHub hält niemanden mehr davon ab, einen Pull Request zu lesen.

## Befund

**Belegt** (nur gelesen):

- Für die Liste gilt „GitHub obendrauf“ schon, für die Einzelansicht nicht. `read` in `src/main/ipc/plugins/pull-requests/view.ts` antwortet erst, wenn Tickets, Einstellungen und `inspect` alle fertig sind.
- `inspect` vergleicht erst lokal und fragt dann GitHub (`online` und `reviewData` in `pr-remote.ts`): mindestens drei Schritte nacheinander, jeder ein eigener Aufruf von `gh` mit bis zu 25 Sekunden Zeit. Das lokale Ergebnis ist bis dahin fertig, wird aber zurückgehalten.
- Solange nichts da ist, zeigt `PullView.vue` in allen vier Reitern nur Titel und Ladezeichen. Dauert es länger als 6 Sekunden, fragt das Handy immer wieder nach, ohne etwas zu zeigen.
- Einzelheiten gelten am Rechner 30 Sekunden. Wer einen Pull Request später erneut öffnet, wartet wieder von vorn; das Handy merkt sich nichts.
- Ein Öffnen liest die Datensätze aller Worktrees mehrfach neu (`pick`, `inspect` und die Suche nach dem Worktree, siehe 213).
- Den Weg nur aus lokalen Commits gibt es schon: `inspect` mit `local`. Das Handy nutzt ihn nicht.

**Nicht gemessen:** wie lange GitHub je Pull Request wirklich braucht.

## Abnahmekriterien

- [x] Beschreibung, Tickets, Branch und, wenn die Commits auf dem Rechner liegen, die Änderungen stehen da, ohne dass GitHub geantwortet hat.
  - Prüfung: critical · Unit-Test mit einem GitHub, das nie antwortet · manual
- [x] Prüfungen und Diskussion zeigen je für sich „lädt“, Inhalt oder Grund mit „Erneut versuchen“. Scheitert eins, bleibt das andere stehen.
  - Prüfung: standard · Komponententest · manual
- [x] Ohne Netz oder Anmeldung bei GitHub bleibt alles aus Git lesbar, und ein Satz sagt, was fehlt.
  - Prüfung: standard · Komponententest · manual
- [x] Zeigt GitHub einen neueren Commit als der Rechner, steht das bei den Änderungen; Prüfungen eines anderen Commits erscheinen nie als die des gezeigten.
  - Prüfung: critical · Unit-Test
- [x] Wer einen Pull Request erneut öffnet, sieht sofort den letzten Stand mit seinem Alter, während der neue lädt.
  - Prüfung: standard · Komponententest · manual
- [ ] Nachladen verschiebt weder Leseposition noch Reiter noch einen angefangenen Text.
  - Prüfung: standard · Komponententest · manual
- [x] Wer die Ansicht verlässt, wartet nicht: Zurück und Reiterwechsel gehen jederzeit.
  - Prüfung: standard · Komponententest · manual
- [ ] Übergeben an den Autopiloten prüft weiter gegen den frischen Stand von GitHub, nie gegen den gemerkten.
  - Prüfung: critical · Unit-Test

## Comments

- 26.12.2026, Feedback: Annahme: Mit „Integrationen“ ist vor allem GitHub gemeint. Für Azure DevOps soll dieselbe Trennung gelten; dieser Weg ist nicht untersucht.
- 26.12.2026, Projektleitung: angenommen, nach 208 und vor 213.
- 26.12.2026, Umsetzung: gebaut. Das Handy fragt beim Öffnen zuerst `/pull-at-once/` und danach wie bisher `/pull/`. Der erste Weg fragt GitHub nie: Er nennt den letzten vollen Stand mit Alter, sonst den aus Git (`src/main/remote-control/pull-views.ts`). Gemerkt wird je Pull Request am Rechner, nur im Speicher, höchstens 30, und gilt für fehlende Prüfungen nur beim selben Commit; eine Übergabe löscht ihn.
  - Prüfungen und Diskussion scheitern jetzt einzeln (`reviewData`). Fehlt eins, gilt der Stand am Rechner nicht als Nachweis für eine Freigabe. Das sieht auch die Ansicht am Rechner: Sie zeigt dann, was da ist, mit dem Grund.
  - Auch ein Pull Request, den der Rechner nur von GitHub kennt, behält ohne Netz seine Änderungen, wenn die Commits hier liegen.
  - Das Alter steht im Kopf neben den Zuständen. Den Satz, was fehlt, zeigt die Übersicht; die übrigen Reiter nennen den Grund mit „Erneut versuchen“ an der Stelle.
  - Die Leseposition hält `use-steady-scroll.ts`; ist die CI nach der Liste rot, steht ihr Platz schon vor den Namen fest.
  - Azure DevOps nutzt denselben Weg; eigens geprüft ist das nicht. Dort kommen Prüfungen und Diskussion weiter in einem Aufruf.
  - Von Hand offen: am iPhone mit langsamem oder getrenntem Netz des Rechners öffnen.
- 26.12.2026, Umsetzung: `Entwurf grün` für `9f9bc9b4c9` ([Lauf 51996508063](https://github.com/MichaelKayos/Minimap/actions/runs/51996508063)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen: Dass Reiter und angefangener Text beim Nachladen stehen bleiben, und dass eine Übergabe den frischen Stand liest, ist nur teilweise durch Tests belegt; dazu das iPhone mit langsamem Netz.
