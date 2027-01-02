---
stage: verify
---

# 121: Die Uhr eines Entwurfs läuft in einen späteren Test

**What to build:** Der Test des Editors für Arbeitsstände ist auch auf langsamen Rechnern verlässlich. Heute läuft die Uhr, die einen Entwurf nach 300 ms sichert, über das Ende ihres Tests hinaus.

**Type:** bug

**Blocked by:** None

**Status:** ready-for-agent

## Hinweise

- Gefunden in der CI von #453 (Lauf 52927500982, „Unit-Tests (Linux, 2/4)“): `WorkContextEditor.test.ts` erwartete „neu“ und las „Danach“ aus einem früheren Test.
- Nachgestellt: Mit 150 ms Wartezeit vor der Prüfung ist der Test jedes Mal rot, allein gefahren nie. Vermutet: Das späte Sichern macht den alten Pinia-Speicher wieder zum aktiven, und der Test holt sich diesen.

## Abnahmekriterien

- [x] Nach jedem Test der Datei läuft keine Uhr eines Entwurfs weiter, und jeder Test liest den Speicher seines eigenen Aufbaus.
  - Prüfung: standard · Der Test bleibt mit eingebauter Wartezeit grün · manual
  - Beleg: 14 von 14 grün, auch mit 150, 300 und 400 ms Wartezeit; vorher ab 150 ms jedes Mal rot

## Comments
