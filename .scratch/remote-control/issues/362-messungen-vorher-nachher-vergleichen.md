# 362: Zwei Messungen vergleichen und Verschlechterungen erkennen

**What to build:** Aufzeichnungen aus 361 lassen sich benennen, behalten und vergleichen. So ist zu sehen, welche Vorgänge nach einer Änderung schneller oder langsamer wurden.

**Type:** task

**Blocked by:** 361

**Status:** needs-triage

Meldung: FB-139 · Verwandt: 313, 350, 359, systemmonitor/10

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md) · [Diagnostik](../../systemmonitor/specs/diagnostik.md)

## Anlass

„Performance Messungen/Tracing müssen einfacher möglich sein um Bottlenecks einfacher identifizieren und beheben zu können.“ (28.12.2026)

**Nutzen:** Ob eine Behebung gewirkt hat, zeigt eine Gegenüberstellung statt eines Eindrucks.

Der Vergleich ist ein Vorschlag von Feedback, kein ausdrücklicher Wunsch. Er ist abgetrennt, damit 361 klein bleibt und zuerst kommt.

## Abnahmekriterien

- [ ] Eine beendete Aufzeichnung lässt sich mit Namen behalten und löschen. Festgehalten sind Version der App, Dauer und Zeitpunkt.
  - Prüfung: standard · Behalten, App neu starten, wieder öffnen, löschen · Nutzer
- [ ] Zwei Aufzeichnungen stehen nebeneinander, geordnet nach der größten Veränderung, mit Median, 90-%-Wert und Anzahl je Vorgang.
  - Prüfung: review · Test mit zwei bekannten Aufzeichnungen · standard
- [ ] Bei zu wenigen Läufen sagt die Ansicht, dass der Vergleich nicht belastbar ist.
  - Prüfung: standard · Test mit einem einzelnen Lauf · standard
- [ ] Ein Agent kann den Vergleich über die Agenten-API lesen.
  - Prüfung: review · Test der Operation · standard
- [ ] Behaltene Aufzeichnungen enthalten nichts, was 361 ausschließt, und ihre Zahl ist begrenzt.
  - Prüfung: critical · Test der gespeicherten Datei und der Obergrenze · standard

## Comments

- 28.12.2026, Feedback: angelegt aus FB-139.
- 28.12.2026, Projektleitung: Angenommen, nach 361 und nach dem Merge von #372.
