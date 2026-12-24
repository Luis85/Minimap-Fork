# 02: `stores/view.ts` nach Aufgabe teilen

**What to build:** Der Store `view` gibt heute 72 Mitglieder zurück; er wird nach Aufgabe in mehrere Stores geteilt (etwa Ansicht und Navigation, Felder und Teiler, Datei öffnen und Sprünge), ohne dass sich Verhalten ändert.

**Type:** task

**Blocked by:** 76

**Status:** ready-for-agent

## Befund

- `src/renderer/src/stores/view.ts:490`: Das `return` nennt 72 Mitglieder: Ansicht und Navigation (`view`, `navigate`, `switchWorkspace`, `onNavigated`, `park`, `unpark`), Felder und Teiler (`activate`, `activateNeighbour`, `moveDivider`, `takeShares`, `balancePanes`, `toggleMaximized`, `splitPane`, `hover`, `previewEdge`), Abfragen (`paneOfSession`, `paneOfFile`, `contentOf`, `sessionsInPanes`), Dateien und Sprünge (`showFile`, `showFileBeside`, `showFileAt`, `queueJump`, `jumpOf`, `takeJump`).
- 83 Dateien unter `src/renderer/src/` und 124 Testdateien importieren `stores/view`. Jede Änderung am Rahmen berührt dieselbe Datei.
- Die Datei hat etwa 383 Codezeilen; die Grenze von ESLint ist 400 (`eslint.config.js:688`). Der nächste Schritt passt kaum noch hinein.
- Den Reducer (`frame/main-view.ts`) und die Übergänge (`frame/view-transitions.ts:79`) gibt es schon als reine Module; offen ist der Schnitt des Stores. Vorbild für den Schnitt ist oberflaechen-architektur/11 (acht Stores aus einem, Entwurf vor dem Bauen); dessen offenes Kriterium „keine Store-Datei über 500 Zeilen“ hängt auch an dieser Datei.

## Abnahmekriterien

- [ ] Der Store ist nach dem Entwurf aus Ticket 76 geteilt (`research/schnitt-store-view.md`): Stores, Mitglieder je Store, wer wen kennt, ohne Kreis.
  - Prüfung: standard · Schnitt nennt jedes Mitglied des `return` genau einmal · manual
- [ ] Kein Store aus dem Schnitt gibt mehr als etwa 30 Mitglieder zurück, keine Datei liegt über 300 Codezeilen.
  - Prüfung: standard · Zählung der Mitglieder und Codezeilen je neuer Datei im Kommentar · manual
- [ ] Verhalten unverändert: Tests ändern sich nur in Importen und im Store, an dem ein Mitglied hängt.
  - Prüfung: standard · Diff der Tests zeigt nur Importe und Store-Namen · manual
- [ ] `npm run check:fast`, die betroffenen E2E (`node tests/e2e/run.mjs --affected`) und `npm run quality:change` sind grün, ohne neuen Befund; der CI-Lauf am Draft-PR des Tickets ist grün (`Entwurf grün`).
  - Prüfung: standard · Ergebnis der Läufe im Kommentar · manual
- [ ] `docs/architecture.md` (Abschnitt „Was der Hauptbereich zeigt“) und das Rezept `docs/howto/ansicht-im-hauptbereich.md` nennen die neuen Stores.
  - Prüfung: standard · Text gegen die neuen Dateien abgeglichen · manual

## Comments

- 2026-12-24, nachgeprüft auf `abbbc1c12` und auf `ready-for-agent` gesetzt (Luis: nachprüfen und freigeben). `stores/view.ts` hat 565 Zeilen und gibt rund 74 Mitglieder zurück (grob gezählt; im Befund 72). 108 Dateien unter `src/renderer/src/` importieren den Store (im Befund 83). Seit #277 liegen Tabs und Verlauf schon in `stores/view-tabs.ts` und `stores/view-history.ts`; der Schnitt zählt sie mit. Die Zeilennummern im Befund sind veraltet, der Befund selbst gilt. Blockiert oberflaechen-architektur/25.
- 2026-12-24, für den Autopilot nachgeführt: Prüfweg nach `AGENTS.md` (schnelle Schleife lokal, CI am Pull Request); der Schnitt entsteht vorher in Ticket 76, das der Nutzer liest und schließt.
