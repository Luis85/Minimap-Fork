# 48: Aktivierung, Filter und Pflichtprüfungen im Host verbinden

**What to build:** Die Host-Laufzeit führt die korrigierten Ereignis- und Aktivierungspfade über einen Lebenszyklus zusammen.

**Type:** task

**Plan:** [Umsetzungsplan · C](../../architecture/specs/plugin-app-core.md#c-gemeinsamer-stand) · [Review · Integration](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** 47

**Status:** needs-triage

## Umfang

Gemeinsamer Integrationsstand aus #288 und #289. In src/extension-host/run.ts, activation.ts, events.ts sowie den Gegenstellen unter src/main/ipc/plugins die Registrierung vom laufenden Prozess unterscheiden. Die vereinbarte Herkunft und die Filteroptionen von on bis zur Zustellung beibehalten.

## Abnahmekriterien

- [ ] Zwei gleichzeitige Aufrufe und ein Startsignal aktivieren eine Instanz genau einmal. Eine Abhängigkeit ist vor Nutzung aktiv.
  - Prüfung: review · Gefilterte A- und B-Meldungen während des Starts erreichen nur aktive Empfänger in der richtigen Reihenfolge. · manual
- [ ] Ein verpflichtender Eingriff vor dem ersten Aufruf aktiviert den zuständigen Handler oder hält die Ausführung an.
  - Prüfung: review · Der Test beginnt vor dem ersten Start und wiederholt ihn während eines Hostwechsels. Kein unkontrollierter Lauf beginnt. · manual
- [ ] Abschalten und Startfehler beenden Beiträge, Abos und Timer. Alte Antworten werden von der neuen Generation getrennt.
  - Prüfung: review · Nach zehn Wechseln entspricht die Zahl aktiver Registrierungen dem Anfangsstand. M1, A1–A3 und B1–B2 bestehen. · manual

## Comments

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
