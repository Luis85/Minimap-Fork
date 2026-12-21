---
stage: build
---

# 44: Pflichtprüfungen beim Hostwechsel erhalten

**What to build:** Während eines Host-Neustarts erscheint eine angemeldete Pflichtprüfung vorübergehend als nicht vorhanden.

**Type:** bug

**Plan:** [Umsetzungsplan · A](../../architecture/specs/plugin-app-core.md#a-ereignisse-und-workflows) · [Review · A3](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** prozesse-und-zusammenbau/13

**Status:** ready-for-agent

## Was passiert

Während eines Host-Neustarts erscheint eine angemeldete Pflichtprüfung vorübergehend als nicht vorhanden.

## Erwartet

Der Test hält refresh nach dem Ausstieg an. Neue Läufe und Aufgaben warten, bis ihre verpflichtende Prüfung eine gültige Entscheidung liefert.

## Umfang

PR #288, zuletzt 11c648cd7. In src/main/ipc/plugins/extension-host.ts und src/main/workflows/intercept/registry.ts die benötigten Prüfungen von der aktuellen Verbindung trennen. Vor Lauf und Aufgabe dieselbe Ausfallregel in src/main/workflows/intercept/gate.ts anwenden. Keine Änderung der Rechteentscheidung aus ADR 0033 in diesem Ticket.

## Abnahmekriterien

- [ ] Der Test hält refresh nach dem Ausstieg an. Neue Läufe und Aufgaben warten, bis ihre verpflichtende Prüfung eine gültige Entscheidung liefert.
  - Prüfung: critical · Bei Ausfall steht der Lauf mit Grund interceptor. Vor der Entscheidung erreicht kein Auftrag den Ausführungsadapter. · manual
- [ ] Ein überholter Host kann keine neue Prüfung abschließen. Wiederholen und bewusstes Überspringen sind im Journal je Schritt unterscheidbar.
  - Prüfung: critical · Mit zwei Host-Generationen und verspäteter Antwort wird genau die richtige Anfrage erledigt. · manual
- [ ] Bewusstes Abschalten, fehlende Deklaration, isolierter Testlauf und Startfehler sind getrennte Fälle.
  - Prüfung: critical · Ohne angemeldete Pflichtprüfung gibt es keinen künstlichen Wartezustand. Der Prozessausfall einer erforderlichen Prüfung erzeugt ihn dagegen zuverlässig. · manual

## Comments

21.12.2026 · 8f40e2a11 · Die Pflichtprüfung bleibt beim Neustart im Sollbestand. Der Lauf wartet, bis der berechtigte Host wieder antworten kann. Freigabe zur Umsetzung nach dem [Abgleich des Zielstands](../../architecture/research/plugin-app-core/ausgangsstand.md). Persönliche Abnahme von Prozesse und Zusammenbau 13 bleibt offen.

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
