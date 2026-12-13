---
stage: verify
---
# 02: Overlay der Suche mit Aktionen

**What to build:** Das Overlay der Suche mit Eingabefeld, Gruppen und Filter-Reitern, geöffnet über Mod+K und die Lupe in der Titelzeile, mit der Schnittstelle für Quellen und den Aktionen aus dem Befehlsregister als erster Quelle.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q1–Q7, Q12, Q13, Q20, Q21, Q25, Q26, Q32, Q33. Vorlage ist der abgenommene Clickdummy aus 01.

## Abnahmekriterien

- [x] Lupe in `TitleBar.vue` direkt vor `right-sidebar-toggle`, Befehl im Register mit Mod+K; Mod+K greift auch mit Fokus im Terminal.
- [x] Overlay über den Dialog-Store (`stores/dialogs.ts`); Esc und Klick daneben schließen, der Fokus kehrt zurück.
- [x] Filter-Reiter Alle · Sessions · Aktionen · Tickets · Dateien · Chats · Text; Strg+Tab und Strg+Umschalt+Tab wechseln; Präfixe `>` und `#` wechseln sichtbar.
- [x] Schnittstelle `SearchSource` (`id`, `search(query, signal)`, `open(hit, mode)`); unter „Alle“ feste Gruppenreihenfolge, höchstens fünf je Gruppe, leere Gruppen entfallen; unscharfer Abgleich mit Hervorhebung.
- [x] Quelle „Aktionen“ aus `src/shared/commands.ts` mit Titel und Kürzel, nur freigegebene Befehle; Enter führt aus.
- [x] Ohne Eingabe stehen die Schnellaktionen oben. Auf der Startseite ohne Ordner zeigt die Suche nur Aktionen.
- [x] ARIA: Eingabe als `combobox`, Treffer als `listbox` mit `aria-activedescendant`; Texte in Deutsch und Englisch.
- [x] Unit-Tests für Rangfolge, Gruppen, Präfixe und Tasten; E2E: Öffnen per Lupe und Mod+K (auch aus dem Terminal), Aktion ausführen, Esc.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 1 und in `feature/suche` gemergt (462fd736); Prüfung am Ende des Laufs.
- 2026-12-12: Prüfung am Ende des Laufs: `npm run check` mit Typprüfung, Lint, Format, Build, Budget und Qualität grün; Unit-Tests 8363 bestanden, 3 nur unter Last rot (ProjectSetup, claude-provider/turns), allein grün; `npm run quality:change` gegen 61a12688 ohne Befund; E2E fake 214 bestanden, 3 unter Last rot und allein grün, dazu 22b „Strg+F öffnet die Suche …“ nachgeführt und grün (Strg+F aus der Seitenleiste öffnet die Suche mit „Sessions“, wie im abgenommenen Klickdummy). Alle Kriterien erfüllt, in die Prüfspalte. Zur Abnahme, Abweichungen vom Klickdummy: „Alle“ auf der Startseite zeigt 10 Schnellaktionen statt 4 (dazu die zuletzt geöffneten Ordner aus 05); „Alle …“ ist die letzte Zeile einer gekürzten Gruppe statt eines Knopfs im Kopf (per Tastatur erreichbar); Mod+P/Mod+F in der offenen Suche wechseln den Reiter, behalten aber die Eingabe (Klickdummy leert sie).
- 2026-12-13: Entscheidungen zu den offenen Punkten: (1) Auf der Startseite zeigt „Alle“ ohne Eingabe als Schnellaktion nur „Ordner öffnen …“, dann „Zuletzt geöffnet“; der Rest über „Aktionen“ oder die Eingabe. (2) „Alle …“ bleibt die letzte Zeile der gekürzten Gruppe, angenommen. (3) Mod+P/Mod+F in der offenen Suche wechseln den Reiter und leeren die Eingabe wie im Klickdummy; Strg+Tab und Klick behalten sie. (1) und (3) umgesetzt in `feature/suche-02-rest`; festgehalten in der Spec (K2–K4).
