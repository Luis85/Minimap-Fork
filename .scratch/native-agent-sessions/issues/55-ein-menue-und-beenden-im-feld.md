# 55: Ein ⋯-Menü und Beenden in der Kopfzeile einer Agenten-Session

**What to build:** Die Kopfzeile einer Agenten-Session hat heute zwei ⋯: die Aktionen der Session (`NativeActions.vue`) und das Menü des Feldes (`PaneMenu.vue`, ohne Session). Daraus wird ein ⋯ wie bei einer Terminal-Session, mit Umbenennen, den Aktionen der Agenten-Session und Beenden. Beenden steht dazu als ■ in der Kopfzeile.

**Type:** bug

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Kopfzeile einer Agenten-Session hat genau ein ⋯. Es ist das Menü des Feldes (`PaneMenu.vue`) und zeigt, in Abschnitten: Umbenennen; die Aktionen der Agenten-Session (Vorschau, Übergabe, Team, Automatisierung, dazu Änderungen, Terminal und Plan, wo sie heute erscheinen); die Einträge des Feldes; Beenden am Ende.
- [ ] Jede Aktion öffnet denselben Dialog wie heute aus `NativeActions.vue`; Tastaturbedienung und Fokus wie im übrigen Menü des Feldes.
- [ ] Beenden (`native.close`) steht im ⋯ und als ■ in der Kopfzeile, mit derselben Rückfrage wie heute auf der Kachel (`NativeManagement.vue`). Solange die Session nicht frei ist, ist es gesperrt und nennt den Grund („Unterbrich zuerst den laufenden Auftrag“).
- [ ] Bei einer beendeten Agenten-Session steht statt Beenden „Verlauf lokal löschen“ im ⋯, mit der heutigen Rückfrage.
- [ ] Rechtsklick auf die Kopfzeile öffnet dasselbe Menü.
- [ ] Terminal-Sessions, Shells und übrige Felder behalten ihr Menü unverändert.

## Comments

- 2026-12-19: Gemeldet vom Nutzer („zwei ⋯, Agenten-Sessions lassen sich nicht beenden oder archivieren“). Entschieden: ein Menü im Feld (das des Feldes), Beenden im Menü und in der Kopfzeile. Beenden gab es schon auf Kachel und in „Beendet“ (`NativeManagement.vue`, Commit `fadba9719`), nicht in der Kopfzeile. Archivieren: [56](56-agenten-sessions-archivieren.md).
