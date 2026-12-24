# 58: Kopplung von Remote Control härten

**What to build:** Drei Lücken der Kopplung schließen, ohne das Protokoll zu ändern: Widerruf, Fehlversuche, Vergleich.

**Type:** task

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 149

**Anforderungen:** A11

Fundstellen: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 1.3 und 7.

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] Ein Widerruf wirkt zuerst im Speicher und dann in der Datei; scheitert das Schreiben, bleibt das Gerät trotzdem widerrufen.
  - Prüfung: critical · Test mit einer Ablage, die beim Schreiben scheitert · manual
- [ ] Fehlversuche an `/pair` sind je Absender und insgesamt begrenzt und stehen im Protokoll, ohne den Code.
  - Prüfung: critical · Test mit Versuchen über der Grenze · manual
- [ ] Code und Token werden in fester Zeit verglichen.
  - Prüfung: review · Unit-Test; Suche nach `===` auf Geheimnissen im Adapter · manual

## Comments
