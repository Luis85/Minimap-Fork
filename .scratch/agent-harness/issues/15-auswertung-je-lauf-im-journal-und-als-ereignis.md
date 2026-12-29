# 15: Auswertung je Lauf im Journal und als Ereignis

**What to build:** Je Lauf schreibt der Harness Ergebniswort, Dauer, Verbrauch, Kosten, Eingriffe und erreichte Grenzen ins Journal; das Ereignis meldet Ergebnis, Eingriffe und Grenzen ohne Zahlen (E356).

**Type:** task

**Blocked by:** 10

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 53, 356

**Anforderungen:** A17

## Abnahmekriterien

- [ ] Nach jedem Lauf steht ein Eintrag mit diesen Feldern im Journal der Session; fehlt ein Wert beim Backend, steht „nicht bekannt“, nie 0.
  - Prüfung: standard · Test je Backend · manual
- [ ] Das Ereignis steht im Ereigniskatalog und erreicht Abonnenten des Katalogs. Es trägt keine Zahlen, nur je Messwert „bekannt“ oder „nicht bekannt“; die Werte liefert eine lesende Operation (E356).
  - Prüfung: standard · Test zusammen mit agenten-zugriff/42 · manual
- [ ] Eine Bewertung der Qualität durch ein Modell gehört nicht dazu (E53).
  - Prüfung: review · Kein Modellaufruf in diesem Weg · manual
- [ ] Geheimnisse sind in Journal und Ereignis maskiert.
  - Prüfung: critical · Test mit einem Geheimnis in der Ausgabe eines Werkzeugs · manual

## Comments
