# 94: Eine Freigabe in einem Workflow gilt nur für einen Lauf

**What to build:** Wartet ein Lauf auf die Entscheidung zu einer Frage, zählt eine Antwort nicht, die schon ein anderer Lauf genutzt hat. Minimap wartet dann auf eine neue Antwort, statt den freigegebenen Schritt noch einmal auszuführen.

**Type:** task

**Blocked by:** 91

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 317, 319, 322

Heute gilt eine alte Entscheidung noch einmal, wenn ein Lauf dieselbe Kennung erneut ermittelt (`ownDecision` in `src/main/workflows/triggers/decision-wait.ts`): nach dem Abzweigen vor der Freigabe mit `failed` und `retry`, nach `restart` mit dem ermittelnden Schritt, und bei einem neuen `start` mit der alten Kennung als Startwert.

## Abnahmekriterien

- [ ] Hat ein anderer Lauf derselben Umgebung die Entscheidung schon genutzt, wartet dieser Lauf auf eine neue Antwort und führt den Schritt dahinter nicht aus. Das gilt für jede Art des Aufrufers, auch für den Menschen.
  - Prüfung: critical · Test je Weg (abzweigen, `restart`, neuer `start`) und je Art des Aufrufers · manual
- [ ] Derselbe Lauf behält seine Entscheidung, auch nach einem Neustart der App.
  - Prüfung: critical · Test mit Neustart nach der Antwort und vor dem Schritt dahinter · manual
- [ ] Der wartende Lauf hängt nicht fest: Eine neue oder korrigierte Antwort gibt ihn frei, und seine Anzeige sagt, worauf er wartet.
  - Prüfung: standard · Test am Monitor; Sichtprüfung in der laufenden App · manual
- [ ] Zwei Läufe, die gleichzeitig auf dieselbe Entscheidung warten, nutzen sie nicht beide.
  - Prüfung: critical · Test mit zwei wartenden Läufen und einer Antwort · manual
- [ ] Ticket 91 und `docs/architecture.md` beschreiben die Regel so, wie sie gilt.
  - Prüfung: standard · Dokumente im Diff · manual

## Comments

- 2026-12-26: Aus der Nachprüfung von Paket 03 (`63410c5f1b`), dort in drei Fällen am Monitor nachgestellt. Der Nutzer hat entschieden, dass eine Freigabe nur für einen Lauf gilt (E322).
