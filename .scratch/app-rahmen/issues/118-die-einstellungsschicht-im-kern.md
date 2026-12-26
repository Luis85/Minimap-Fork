---
stage: verify
---

# 118: Die Einstellungsschicht im Kern

**What to build:** Eine Schicht im Kern mit `get`, `set` und `watch`: Sie prüft jeden Wert gegen seine Definition, beim Schreiben und beim Lesen aus einer Datei, schreibt als Einzige und meldet ein Ereignis je Änderung.

**Type:** task

**Blocked by:** 117

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 10, 82, 101, 106, 131, 133, 135, 136

**Anforderungen:** A14, A28

## Abnahmekriterien

- [x] `set` antwortet mit dem Wert oder einem Grund aus `unknown-key`, `invalid`, `not-allowed`, `failed`; ein Schreibfehler der Datei kommt als `failed` zurück.
  - Prüfung: standard · Test je Grund mit dem Fake des Ports · manual
  - Beleg: test · `tests/unit/main/settings/layer.test.ts`: „Setzen“, je Grund ein Fall, `failed` je Ablage mit `memorySettingValues`, bestanden · 5bd8d3ca
- [x] Ein ungültiger Wert in einer Datei fällt beim Lesen auf die Vorgabe; mit dem Merkmal „trägt Rechte“ auf den strengsten Wert der Definition, auch wenn die Vorgabe ein anderer ist. Ist die ganze Datei unlesbar, gilt das für jeden ihrer Werte (A28, E133).
  - Prüfung: critical · Test mit beschädigter Datei und mit beschädigtem Wert, je für einen Schlüssel mit und ohne Merkmal · manual
  - Beleg: test · `tests/unit/main/settings/layer.test.ts`: „Lesen beschädigter Werte“ (Wert und Datei, je mit und ohne Rechte); `tests/unit/main/adapters/app-data/setting-values.test.ts`: „Eine kaputte Datei“, bestanden · 5bd8d3ca
- [x] Jede Änderung meldet ein Ereignis im Ereigniskatalog, gleich aus welcher Tür sie kam.
  - Prüfung: standard · Test: Änderung über den Port, Ereignis beim Abonnenten · manual
  - Beleg: test · `tests/unit/main/settings/layer.test.ts`: „meldet jede Änderung einmal …“, über den echten Sink bis zum Abonnenten, für drei Arten von Aufrufern und alle drei Ablagen, bestanden · 5bd8d3ca
  - Beleg: test · `tests/unit/main/settings/layer.test.ts`: „Ein zweiter Schreiber derselben Datei“, jeder abweichende Schlüssel beim Neulesen, je einmal, bestanden · 8aa8735e4
- [x] Ein Wert mit Geltung `app` liegt im Profil, einer mit `folder` im Projektordner unter `.minimap/`, einer mit `folder` und „lokal“ im Profil je Ordner; Dateinamen und Fassungen kennt nur der Adapter.
  - Prüfung: standard · Test des Adapters je Ablage; Grenztest: kein anderer Import der Dateinamen · manual
  - Beleg: test · `tests/unit/main/adapters/app-data/setting-values.test.ts`: „Ablage je Geltung“; `tests/lint/einstellungsschicht.test.ts` und `tests/lint/profilzugriffe.test.ts`, bestanden · 5bd8d3ca
- [x] Eine Datei neuerer Fassung wird nie überschrieben; Schreiben antwortet dann mit `failed`.
  - Prüfung: critical · Test mit einer Datei höherer Fassung · manual
  - Beleg: test · `tests/unit/main/adapters/app-data/setting-values.test.ts`: „Eine Datei neuerer Fassung bleibt im Profil und im Projekt unverändert“; `tests/unit/main/settings/layer.test.ts`: „schreibt nichts in eine Datei neuerer Fassung“, bestanden · 5bd8d3ca
- [x] Die Schicht kennt nur Schlüssel mit Definition: Zustand der Oberfläche, Bestände und Register von Erteilungen nimmt sie nicht an und antwortet `unknown-key` (E131, E136).
  - Prüfung: standard · Test mit einem Schlüssel des Zustands und dem Namen eines Registers · manual
  - Beleg: test · `tests/unit/main/settings/layer.test.ts`: „Was keine Einstellung ist“, mit `sidebarWidth`, `agentApiAccess`, `workflow-policy.json` und `agent-api/clients.json`, bestanden · 5bd8d3ca

## Comments

- 2026-12-26, Umsetzung: `createSettingsLayer` (`src/main/settings/layer.ts`), Port `src/main/ports/setting-values.ts`, Adapter `src/main/adapters/app-data/setting-values.ts`, Fake `tests/fakes/setting-values.ts`, Ereignis `setting.changed`.
- Die Schicht ist noch nicht im Zusammenbau der App: Ohne Definitionen hätte sie dort nichts zu tun. app-rahmen/120 baut sie mit den ersten Schlüsseln ein. `src/shared/settings.ts` und `createSettings` sind unverändert.
- Ablagen: `setting-values.json` und `folder-settings.json` im Profil, neu neben `settings.json`, damit der Umzug (120) die alte Datei als Sicherung liegen lassen kann. Im Projekt `.minimap/extension-settings/<besitzer>.json`: die Form, in der Erweiterungen ihre Werte je Ordner schon speichern, und ein Ordner, in den Erweiterungen und Interaktionen schon heute nicht schreiben dürfen.
- Über den Wortlaut hinaus: Ersetzt ein Schreiben eine kaputte Datei im Profil, merkt die neue sich das (`$replaced`). Sonst gälte ein nicht genannter Wert mit Rechten danach wieder mit seiner Vorgabe. Eine kaputte Datei im Projekt (etwa ein Git-Konflikt) bleibt liegen, und Schreiben antwortet `failed`.
- Auslegung: Aus einer Liste ohne Rechte fallen nur die ungültigen Einträge, wie heute in `readSettings`. Mit Rechten gilt bei einem ungültigen Eintrag der ganze Wert als ungültig.
- `not-allowed` bekommt jeder Aufrufer außer `owner` für einen Wert mit Rechten. Die Liste der Schlüssel, der Zustand als Wort und die Regel im Fenster bleiben app-rahmen/119.
- Ein Geheimnis lehnt `set` mit `failed` ab, bis es den Schlüsselbund gibt (123); `get` gibt es nie heraus.
- Grenzen: Eine Änderung an der Projektdatei von außen (Editor, `git pull`) gilt beim nächsten Lesen, meldet aber kein Ereignis. Die alte Route der Erweiterungen (`extension-api-store.ts`) beachtet `$version` nicht, bis sie über die Schicht geht. Eine Nutzer-Erweiterung mit der `id` `core` teilte sich die Projektdatei mit dem Kern; `reserved-id` sperrt den Namen heute nicht.
- Im Fenster steht `setting.changed` in der Auswahl der Ereignisse für Workflows („Einstellung · Geändert“), wie jedes Ereignis des Katalogs.
- **Frage:** Gilt ein Wert je Ordner im Profil (`local`) auch in den Worktrees des Ordners? Heute hat jeder Ordner nur seinen eigenen Eintrag: Ein Worktree ohne Eintrag bekäme die Vorgabe, auch wenn sein Hauptordner strenger eingestellt ist. Empfehlung: ja, für einen Worktree ohne eigenen Eintrag gilt der des Hauptordners (`ProjectPlaces.counterpart`), entschieden vor dem ersten solchen Schlüssel (app-rahmen/133, 137).
- Nicht geprüft: Windows und macOS (Umbenennen und Kopieren der Dateien), E2E, Bau, CI. `quality:change` gegen dd32d4ce: kein neuer Befund außer einem CRAP-Wert aus geschätzter Coverage (`plainSchema`).
- 2026-12-26, Befund der unabhängigen Prüfung behoben: `set` verglich mit dem gemerkten Stand von `setting-values.json` und meldete Erfolg, ohne zu schreiben, wenn ein zweiter Schreiber die Datei geändert hatte. Es liest jetzt vor dem Vergleich die Datei. Weicht sie vom gemerkten Wert ab, meldet es auch das als `setting.changed`. Tests in `layer.test.ts`: „Ein zweiter Schreiber derselben Datei“. Die Ablagen `local` und Projekt lesen schon immer neu.
- Grenze: `get` und `current` geben für Werte mit Geltung `app` weiter den gemerkten Stand, bis hier das nächste `set` läuft oder die App neu startet; eine fremde Änderung am Profil meldet bis dahin kein Ereignis. Vor den ersten Schlüsseln mit Rechten (app-rahmen/133) zu klären, falls dann ein zweiter Prozess schreibt.
- Nachbarstelle, nicht geändert: `createSettings` (`src/main/settings/settings.ts`) vergleicht ebenso mit seinem gemerkten Stand. Heute schreibt dort nur ein Prozess, und die Schlüssel ziehen ab app-rahmen/120 in die Schicht um.
- 2026-12-26, Befunde der Gegenprüfung (6cc5eb9e87) behoben:
  - P2-2: `setting-values.json` und `folder-settings.json` stehen in der Liste der gesperrten Dateien (`SHARED_FILES`). Die Liste zog dafür aus dem Adapter zu `APP_FILES` in `src/main/ports/app-data.ts`, weil `tests/lint/einstellungsschicht.test.ts` die Dateinamen sonst nirgends erlaubt. Auch ob die alte Datei kaputt war, liest der Adapter jetzt unter der Sperre. Test mit zwei echten Prozessen an beiden Dateien: `tests/unit/main/settings/layer.two-processes.test.ts`. Der zweite bekommt `failed`, solange der erste schreibt, und danach gilt seine strengere Wahl; ohne die Sperre rot.
  - P2-3: Werte mit Rechten lesen `get` und `current` immer frisch. Jedes Neulesen einer Ablage meldet alle Schlüssel, die die Schicht zuletzt anders herausgab, je einmal, auch wenn ein Abonnent beim Melden selbst liest. Damit ist die Grenze oben für Werte mit Rechten hinfällig.
- Was bleibt: Werte für alle Ordner ohne Rechte gelten aus dem Speicher, bis die Schicht etwas in dieser Datei neu liest. Sie beobachtet die Dateien nicht; ohne ein Lesen oder Setzen meldet niemand eine fremde Änderung. Setzen zwei Prozesse denselben Schlüssel nacheinander, gilt der letzte.
- Auslegung: Ist die Datei gerade nicht lesbar (`io`), gilt mit Rechten sofort der strengste Wert, ohne Rechte weiter der gemerkte. Dasselbe Problem steht je Schlüssel einmal im Protokoll, bis sich der Stand ändert.
- Wartet ein Schreiben auf die Sperre, steht der Prozess dabei bis zu 2,5 s, wie schon bei `autopilot.json`.
- Die Sperre gilt nur im Profil. Zwei Prozesse, die dieselbe Datei im Projekt schreiben, sind nicht geprüft; dort liegt nie ein Wert mit Rechten.
- P2-4 und P2-6 stehen als Kriterien in 137 und 136. Nicht geprüft: Windows und macOS, E2E, Bau, CI.
- 2026-12-26, Befund der zweiten Gegenprüfung (a95af9faa) behoben: Ein `set` verwarf den gemerkten Stand auch dann, wenn die Datei gerade nicht lesbar war (`io`); danach galten alle Werte für alle Ordner ohne Rechte mit ihrer Vorgabe und meldeten das. Jetzt gelten sie weiter, bis die Datei wieder lesbar ist. Zwei Nachbarstellen mitbehoben: Scheitert `set`, meldet auch der gesetzte Schlüssel nichts, solange sein gemerkter Wert gilt; und ist die Datei gleich nach einem gelungenen Schreiben nicht lesbar, gilt der neue Wert trotzdem. Tests in `layer.test.ts`: „gilt alles Gemerkte weiter“ und „gleich nach dem Schreiben nicht lesbar“, ohne die Behebung rot.
- Grenze, unverändert: Werte je Ordner (`local`, Projekt) merkt sich die Schicht nicht. Ist ihre Datei gerade nicht lesbar, gilt ohne Rechte die Vorgabe, mit Rechten der strengste Wert.
- 2026-12-26, **Entscheidung des Nutzers** zur Frage nach den Worktrees (E324, über die Leitung): Ein Worktree ohne eigenen Eintrag erbt den Wert seines Hauptordners. Seine Zugehörigkeit wird in beide Richtungen geprüft, im Zweifel gilt der strengste Wert, und was einengt, lockert ein eigener Eintrag nicht. Gebaut wird es mit dem ersten solchen Schlüssel (133).
