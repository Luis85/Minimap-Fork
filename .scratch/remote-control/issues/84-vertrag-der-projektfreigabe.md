---
stage: verify
---
# 84: Projektgrenzen als ausführbare Vertragsfälle festlegen

**What to build:** Eine gemeinsame Testmatrix beschreibt, welche Kombinationen aus Betriebsart, Projekt, Gerät und Aktion erlaubt sind. Sie dient später dem Tor und den Adaptertests als dieselbe Erwartung.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 1, 2, 3, 4

**Anforderungen:** A1, A2, A3, A4

Mit projektneutralen Beispieldaten unter `fixtures/remote-control/` und einem Test unter `tests/unit/` beginnen. Vorhandene Zuordnung aus agenten-zugriff/49 referenzieren. Keine zweite produktive Rechteprüfung und keinen Listener bauen.

## Abnahmekriterien

- [x] Ohne expliziten Modus bleiben lokale Kopplung und fensterloses Schreiben ausgeschlossen. Im Modus braucht jede Aktion eine passende Projektbindung.
  - Prüfung: critical · Gegenprobe mit identischem Gerät in beiden Modi verweigert ohne Erteilung. · manual
- [x] Zwei Geräte, zwei ausgewählte Projekte und ein drittes Projekt aus einem Client-Token decken Liste, Einzelabruf, Strom, Auftrag, Start, Antwort und Entzug ab.
  - Prüfung: review · Jede Zeile enthält einen erwarteten Entscheid und eine Begründung aus E3 oder E4. · manual
- [x] Jeder vom Server angebotene Weg aus #372 ist einem Katalogaufruf, einer Ausnahme vor Anmeldung oder einer ausdrücklichen Ablehnung zugeordnet.
  - Prüfung: review · Ein neuer unklassifizierter Weg lässt den Vertragstest scheitern. · manual

## Comments

- 26.12.2026, Umsetzung: gebaut. `fixtures/remote-control/project-access.json` nennt je Betriebsart, Gerät, Projekt und Handlung genau einen Entscheid mit Begründung, dazu den Entzug und wer koppeln darf. `fixtures/remote-control/ways.json` ordnet jeden Weg der Handyseite einer Kennung aus agenten-zugriff/49, einer Ausnahme vor der Anmeldung oder einer Ablehnung zu. Test: `tests/unit/main/adapters/remote-control/server-contract.test.ts`, 8 Fälle, örtlich grün.
  - Der Test fragt den echten Server mit einem gekoppelten Gerät nach jeder gemeinsamen Adresse. Gegenprobe: Eine erfundene Handlung und eine erfundene Adresse ließen ihn je scheitern.
  - Die Entscheide sind im Test ein zweites Mal als Regel aufgeschrieben und werden verglichen. An der App ist nichts geändert. Tor und Adapter prüfen erst 86 bis 89 gegen diese Fälle, der Entzug (`changes`) ist bis dahin nur beschrieben.
  - Annahmen: Ein Gerät, das nur am Terminal gekoppelt ist, ist ohne den Modus niemand (`no-caller`), auch zum Lesen. „Für diese Session erlauben“, Zurücknehmen und Fortsetzen vorgemerkter Nachrichten und der Ausgang eines Auftrags haben in #369 keine Kennung und sind darum abgewiesen; 89 braucht für den Ausgang einen Vertrag.
  - Abgleich mit #369 (`0127d591b3`): Die Liste je Gerät ist unverändert.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `cecc651a4e`, Lauf 51995740756 (Unit-Tests, E2E, Build, Typprüfung). Alle drei Kriterien sind als Vertragsfälle erfüllt; die Durchsicht der einzelnen Entscheide steht aus.
