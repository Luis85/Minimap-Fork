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
- 2026-12-25, Befund nach dem Merge von #79: ein weiterer Beitrag nach Maß, `boardEditor` (`src/renderer/src/plugins/define.ts:93`, `src/renderer/src/frame/plugin-slots.ts:129` und `:149`, `src/renderer/src/stores/plugin-slots.ts:153`). Die Canvas bietet ihn an (`src/renderer/src/plugins/canvas/index.ts:15`), nur das Whiteboard liest ihn („Im Editor öffnen“); der Rahmen reicht ihn durch, ohne einen Typ eines Bereichs zu importieren. Nach Entscheidung 20 und A7 wird er eine Fähigkeit. Die Zahl 11 im Kriterium und im Plan zählt ihn nicht mit, ebenso wenig `autopilotTemplates` und `autopilotStack` aus #333.
