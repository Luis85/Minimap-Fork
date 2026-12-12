---
stage: build
---
# 02: Overlay der Suche mit Aktionen

**What to build:** Das Overlay der Suche mit Eingabefeld, Gruppen und Filter-Reitern, geöffnet über Mod+K und die Lupe in der Titelzeile, mit der Schnittstelle für Quellen und den Aktionen aus dem Befehlsregister als erster Quelle.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q1–Q7, Q12, Q13, Q20, Q21, Q25, Q26, Q32, Q33. Vorlage ist der abgenommene Clickdummy aus 01.

## Abnahmekriterien

- [ ] Lupe in `TitleBar.vue` direkt vor `right-sidebar-toggle`, Befehl im Register mit Mod+K; Mod+K greift auch mit Fokus im Terminal.
- [ ] Overlay über den Dialog-Store (`stores/dialogs.ts`); Esc und Klick daneben schließen, der Fokus kehrt zurück.
- [ ] Filter-Reiter Alle · Sessions · Aktionen · Tickets · Dateien · Chats · Text; Strg+Tab und Strg+Umschalt+Tab wechseln; Präfixe `>` und `#` wechseln sichtbar.
- [ ] Schnittstelle `SearchSource` (`id`, `search(query, signal)`, `open(hit, mode)`); unter „Alle“ feste Gruppenreihenfolge, höchstens fünf je Gruppe, leere Gruppen entfallen; unscharfer Abgleich mit Hervorhebung.
- [ ] Quelle „Aktionen“ aus `src/shared/commands.ts` mit Titel und Kürzel, nur freigegebene Befehle; Enter führt aus.
- [ ] Ohne Eingabe stehen die Schnellaktionen oben. Auf der Startseite ohne Ordner zeigt die Suche nur Aktionen.
- [ ] ARIA: Eingabe als `combobox`, Treffer als `listbox` mit `aria-activedescendant`; Texte in Deutsch und Englisch.
- [ ] Unit-Tests für Rangfolge, Gruppen, Präfixe und Tasten; E2E: Öffnen per Lupe und Mod+K (auch aus dem Terminal), Aktion ausführen, Esc.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 1 und in `feature/suche` gemergt (462fd736); Prüfung am Ende des Laufs.
