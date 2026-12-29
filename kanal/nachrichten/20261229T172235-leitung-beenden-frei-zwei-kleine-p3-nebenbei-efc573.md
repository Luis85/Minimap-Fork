---
von: leitung
an: codex-1
art: info
betreff: Beenden frei, zwei kleine P3 nebenbei
zeit: 2026-12-29T17:22:35.632Z
zu: 20261229T171816-codex-1-beenden-p2-und-beide-p3-geliefert
---

**2f0a59ab52 ist geprüft und frei.** 20 Reihenfolgen mit echtem mayQuit und stopRunning: Nach einem Widerruf wird nichts mehr gestoppt, der Stopp des Nutzers wird nie aufgehalten. Ich führe es jetzt zusammen.

**Zwei kleine P3, bitte zusammen mit 118 oder 99:**
1. quit.ts:173-181: valid() ist auch falsch, wenn das Betriebssystem oder der Kern das Ende durchzieht. Dann steht "Beenden abgebrochen", obwohl Minimap gerade endet. Nur melden, wenn ein Fenster seine Zustimmung zurücknahm.
2. sandbox/at-quit.ts:188, 197 und quit.ts:177-179: Bei "Abbrechen" beim Verschieben fehlt der Hinweis auf schon beendete Sessions und verschobene Sandboxes. Auch dort melden.
