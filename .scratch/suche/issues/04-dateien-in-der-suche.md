---
stage: build
---
# 04: Dateien in der Suche; Mod+P öffnet die Suche

**What to build:** Dateinamen werden in der Suche gefunden, über den vorhandenen Worker; Mod+P und der Knopf im Reiter „Files“ öffnen die Suche mit „Dateien“, `FileSearch.vue` bleibt nur als Dateiauswahl.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q12, Q13, Q18, Q19.

## Abnahmekriterien

- [ ] Quelle „Dateien“ über `search/search.worker.ts` und `explorer/fuzzy.ts`, mit der bisherigen Rangfolge (`.git` und `node_modules` hinten).
- [ ] Mod+P (Befehl `file-search`) und der Knopf im Kopf des Reiters „Files“ öffnen die Suche mit „Dateien“.
- [ ] Enter öffnet die Vorschau, Mod+Enter daneben.
- [ ] `FileSearch.vue` bleibt für Canvas und Ticket-Referenzen unverändert nutzbar.
- [ ] E2E `18-datei-suchen` auf die Suche umgestellt und grün.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 2 und in `feature/suche` gemergt; Prüfung am Ende des Laufs. Offen: aus „Datei wählen“ unter „Alle“ geöffnete zuletzt verwendete Datei füllt das leere Feld nicht.
