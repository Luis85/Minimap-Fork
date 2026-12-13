---
stage: verify
---
# 04: Dateien in der Suche; Mod+P öffnet die Suche

**What to build:** Dateinamen werden in der Suche gefunden, über den vorhandenen Worker; Mod+P und der Knopf im Reiter „Files“ öffnen die Suche mit „Dateien“, `FileSearch.vue` bleibt nur als Dateiauswahl.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q12, Q13, Q18, Q19.

## Abnahmekriterien

- [x] Quelle „Dateien“ über `search/search.worker.ts` und `explorer/fuzzy.ts`, mit der bisherigen Rangfolge (`.git` und `node_modules` hinten).
- [x] Mod+P (Befehl `file-search`) und der Knopf im Kopf des Reiters „Files“ öffnen die Suche mit „Dateien“.
- [x] Enter öffnet die Vorschau, Mod+Enter daneben.
- [x] `FileSearch.vue` bleibt für Canvas und Ticket-Referenzen unverändert nutzbar.
- [x] E2E `18-datei-suchen` auf die Suche umgestellt und grün.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 2 und in `feature/suche` gemergt; Prüfung am Ende des Laufs. Offen: aus „Datei wählen“ unter „Alle“ geöffnete zuletzt verwendete Datei füllt das leere Feld nicht.
- 2026-12-12: Prüfung am Ende des Laufs: `npm run check` mit Typprüfung, Lint, Format, Build, Budget und Qualität grün; Unit-Tests 8363 bestanden, 3 nur unter Last rot (ProjectSetup, claude-provider/turns), allein grün; `npm run quality:change` gegen 61a12688 ohne Befund; E2E fake 214 bestanden, 3 unter Last rot und allein grün, dazu 22b „Strg+F öffnet die Suche …“ nachgeführt und grün (Strg+F aus der Seitenleiste öffnet die Suche mit „Sessions“, wie im abgenommenen Klickdummy). Alle Kriterien erfüllt, in die Prüfspalte. Der offene Punkt von oben (zuletzt verwendete Datei füllt das leere Feld von „Datei wählen“ nicht) ist behoben mit 9b67ee4c2: Sie öffnet jetzt über die Quelle „Dateien“.
