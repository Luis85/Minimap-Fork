# 01: Clickdummy: Knopf und Dialog „Autopilot“

**What to build:** Ein klickbarer Clickdummy (Skill `ui-clickdummy`) zeigt den Knopf „Autopilot“ im Kopf von „Alle Sessions“ in seinen Zuständen, den Dialog „Autopilot“ und eine automatisch gestartete Session im Raster.

**Type:** prototype

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitte „Entscheidungen“ und „Dialog ‚Autopilot‘“.

## Abnahmekriterien

- [ ] Clickdummy unter `.scratch/always-on-agents/prototype/autopilot/` im echten Stil der App, mit echten Daten dieses Repos.
- [ ] Knopf vor „Beendet (n)“ mit den Zuständen „Autopilot aus“, „Autopilot · 1 läuft · 4 bereit“ und „Autopilot angehalten“ (Q20).
- [ ] Dialog mit Ein/Aus, Auslöserspalte, Features oder Epics, Gleichzeitigkeit (1–4), Vorlage je Einstieg (`auto-ticket`, `auto-bug-ticket`), Modell, Effort und Berechtigungsmodus ohne „Alles erlauben“ (Q15, Q16, Q26).
- [ ] Im Dialog die laufenden, wartenden und hängengebliebenen Tickets, bei hängengebliebenen „Erneut starten“ (Q13), und die letzten Läufe mit Ergebnis als Wort (Q21).
- [ ] Zustand „angehalten · 3 Starts gescheitert“ (Q14).
- [ ] Session-Karte und Session-Baum mit dem Zusatz „automatisch“ an der Herkunft (Q17).
- [ ] Keine erklärenden Hinweissätze oder Tooltips.

## Comments
