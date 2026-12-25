# 62: Behälter nach Maß werden Fähigkeiten der Bereiche

**What to build:** Jeder Beitrag, den genau ein Bereich liest und den der Rahmen nur durchreicht, wird eine Fähigkeit, die dieser Bereich anbietet und liest.

**Type:** task

**Blocked by:** 13, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61

**Status:** needs-info

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 6 · Entscheidungen 20, 48

**Anforderungen:** A7

**Offen:** Welche der 25 Arten von Beiträgen Fähigkeit wird, nennt der Entwurf aus Ticket 13; danach in ein Ticket je Bereich teilen.

**Geteilte Dateien:** `src/renderer/src/plugins/define.ts`, `frame/plugin-slots.ts`, Store `plugin-slots` (45 Importeure unter `src`, 21 Testdateien).
**Hinweis (Entscheidung 76):** erweiterungen/86 aus Pull Request #369 macht `studioFrame` zur Fähigkeit und `openQuestion` zur Operation `inbox.question.show`. Dieses Ticket nimmt die übrigen Plätze nach Maß und baut nach dem Abgleich.


## Abnahmekriterien

- [ ] Für jeden der 11 Beiträge nach Maß in `plugins/define.ts` gibt es eine Fähigkeit nach dem Muster `design-studio.tabs`; der Eintrag im Katalog der Fähigkeiten bleibt beim Kern.
  - Prüfung: standard · Tabelle aus Ticket 13 gegen den Code abgeglichen · manual
- [ ] `frame/plugin-slots.ts` importiert keinen Typ eines Fachbereichs.
  - Prüfung: standard · Importe der Datei in Bereiche: 0 · manual
- [ ] Fähigkeiten bleiben Nutzer-Erweiterungen verschlossen: Ein Manifest, das eine anbietet oder liest, wird abgelehnt.
  - Prüfung: standard · Unit-Test · test

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, berichtigt nach dem Merge von #79 (MAIN333-2), gezählt auf `a8a312c26`: `plugins/define.ts` hat 28 Arten von Beiträgen statt 25, 14 davon nach Maß statt 11. Neu sind drei; jede liest genau ein Bereich, der Rahmen reicht sie nur durch (Entscheidung 20, A7):
  - `autopilotTemplates` (#333): bietet Pull Requests an, liest nur Workflows (`composables/use-autopilot-templates.ts` für `AutopilotList.vue`).
  - `autopilotStack` (#333): bietet Pull Requests an, liest nur Workflows (`components/workflows/autopilots/AutopilotList.vue`).
  - `boardEditor` (#79): bietet die Canvas an, liest nur das Whiteboard (`components/whiteboard/WhiteboardHost.vue`, `composables/use-whiteboard-to-editor.ts`, „Im Editor öffnen“).
  - Das erste Kriterium hier nennt noch 11; A7, Ticket 13, die Zeile „Offen“ oben und die offene Frage im Plan nennen noch 25. Entschieden ist „jede Art aus `define.ts`“ (Entscheidung 94); der Wortlaut kommt mit dem Entwurf.
  - **Aufgefallen, nicht geändert:** Drei der bisherigen elf haben mehr als einen Leser: `ticketHints` (Board und Vorschau), `terminalSession` (`SessionPluginEntry.vue` und `use-session-terminal.ts`) und `studioFrame` (Design-Studio, Interaktionen und Browser, dazu `composables/use-right-draft.ts` und der Rahmen in `stores/right-sidebar.ts`). `settingsGroup` liest nur `SettingsSection.vue`, steht aber nicht bei den nach Maß. Ob sie nach A7 dazugehören, klärt der Entwurf aus Ticket 13.
