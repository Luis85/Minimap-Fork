# 12: Versuch: das Terminal über den Ansichts-Vertrag

**What to build:** Ein Wegwerf-Versuch zeigt, ob das Terminal über Kachel, Feld und rechte Leiste durch einen Ansichts-Vertrag geht, ohne dass der Rahmen eine Datei oder einen Behälter eigens für das Terminal braucht.

**Type:** prototype

**Blocked by:** –

**Status:** ready-for-human

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 10, 12, 17, 37, 49

**Anforderungen:** A15

Der Code wird verworfen; es zählt der Befund. Er steht vor dem Einfrieren der Host-API und ist deshalb das erste Ticket. Berührt im Versuch: `EnvironmentTerminals.vue`, `EnvironmentView.vue`, `LayoutArea.vue`, `LayoutPane.vue`, `RightSidebarContent.vue`, `use-terminal-slots`.

## Abnahmekriterien

- [ ] Auf einem Wegwerf-Branch laufen Session-Terminal und Shell über eine `ViewHost`-Skizze in Kachel, Feld und rechter Leiste; beim Umhängen bleibt dieselbe Instanz bestehen (kein Neuaufbau, der Verlauf im Terminal bleibt).
  - Prüfung: review · Film oder Bildfolge aus `npm run live` im Kommentar · manual
- [ ] Bestanden ist der Versuch, wenn `EnvironmentTerminals.vue` und die vier Bühnen-Props `tileSlots`, `shellSlots`, `paneStages`, `sidebarStage` von `EnvironmentView.vue` entfallen. Der Kommentar nennt bestanden oder widerlegt, mit der Datei, an der es hing.
  - Prüfung: standard · Diff des Versuchs gegen die Liste · manual
- [ ] Der Kommentar hält fest, was der Ansichts-Vertrag dafür braucht: Lebensdauer (verdeckt montiert, Umzug ohne Neuaufbau), was „ein Zuhause je Inhalt“ für das Terminal heißt, und was der Vertrag nicht tragen konnte.
  - Prüfung: review · Liste der Vertragsteile mit Beleg aus dem Versuch · manual
- [ ] Nichts aus dem Versuch landet in `main`; der Branch ist im Kommentar genannt.
  - Prüfung: standard · Kein Commit des Versuchs im Pull Request · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-24, Person: Typ `prototype` holt der Autopilot nicht; der Versuch läuft in einer Sitzung mit dem Nutzer (Entscheidung 70).
