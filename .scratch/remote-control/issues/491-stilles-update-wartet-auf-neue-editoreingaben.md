# 491: Das stille Entwicklungsupdate wartet auf neue Editoreingaben

**What to build:** Beginnt jemand während der letzten Ruheprüfung mit einer ungespeicherten Änderung im Dateieditor, kann das stille Entwicklungsupdate die App trotzdem schließen und die Eingabe kann verloren gehen.

**Type:** bug

**Status:** needs-triage

## Was passiert

Beginnt jemand während der letzten Ruheprüfung mit einer ungespeicherten Änderung im Dateieditor, kann das stille Entwicklungsupdate die App trotzdem schließen und die Eingabe kann verloren gehen.

Statischer Hinweis, noch nicht nachgestellt. `busyAsked` fragt das Fenster nach ungespeicherten Änderungen und wartet anschließend auf die Session- und Shellprüfung. Trifft eine gewöhnliche Editoreingabe nach der Antwort des Fensters während einer dieser Prüfungen ein, erfasst `busyNow` am Ende der Prüfung den geänderten Editorzustand nicht. Meldet auch sonst niemand Arbeit, kann `quitWhen` das Update annehmen und die App ohne Rückfrage beenden. [Ruheprüfung](../../../src/main/quit/calm.ts#L62) · [Stilles Update](../../../src/main/app/quiet-update.ts#L69) · [Fensterantwort](../../../src/renderer/src/stores/editing.ts#L268)

## Was passieren sollte

Solange die neue Änderung ungespeichert ist, bleibt das Fenster offen und das Update wartet ohne Rückfrage. Die Änderung bleibt im Editor und kann gespeichert werden.

## Schritte zum Nachstellen

Vorgesehene Nachstellung im Test

1. Ein stilles Entwicklungsupdate vormerken und die letzte Ruheprüfung bei einem unveränderten Dateieditor beginnen lassen.
2. Nach der Fensterantwort die laufende Session- oder Shellprüfung im Test anhalten, im Editor etwas ändern und die übrigen Prüfungen ohne laufende Arbeit abschließen lassen.

## Abnahmekriterien

- [ ] Ein Test stellt die Eingabe nach der Fensterantwort während der laufenden Prüfung nach. Nach der Korrektur nimmt das Update bei ungespeicherter Änderung den Neustart nicht an, die App bleibt offen und die Eingabe bleibt erhalten.

## Comments

- 30.12.2026, 17:10 Uhr, Projektleitung. Statischer Hinweis auf Stand `de4b079da3`. Nachstellung offen. [Stilles Update bei Ruhe](121-app-bei-ruhe-aktualisieren.md)
- 30.12.2026, zusätzlicher statischer Hinweis. Überholt `session-end` oder `end()` eine laufende Ruheprüfung, ignoriert `quit-flow.ts` deren späte Antwort. Der bereits gestartete Callback in [quiet-update.ts](../../../src/main/app/quiet-update.ts#L74) könnte trotzdem noch `request.accept()` aufrufen und die Vormerkung entfernen. Die Tests zum einmaligen Beenden prüfen diese Nebenwirkung nicht. Beim Nachstellen auch die Vormerkung nach der späten Antwort prüfen.
