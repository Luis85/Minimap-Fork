# 58: Kopplung von Remote Control härten

**What to build:** Vier Lücken der Kopplung schließen, ohne das Protokoll zu ändern: Widerruf, Fehlversuche, Vergleich, Obergrenze der Frist.

**Type:** task

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 149, 169

**Anforderungen:** A11

Was #358 schon bringt und was bleibt: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 12. Kriterium 4 kennt die Zeit der Kopplung noch nicht und kürzt deshalb ab dem Lesen; 59 ersetzt es durch die Frist ab der Kopplung und bringt den Abgleich, sobald es das Journal gibt. Stand je Befund der ersten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 18.

**Wartet auf:** Pull Request #358 (Remote Control ausbauen) in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md), Befunde P1-1 bis P1-7. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Ein Widerruf wirkt zuerst im Speicher und dann in der Datei; scheitert das Schreiben, bleibt das Gerät trotzdem widerrufen.
  - Prüfung: critical · Test mit einer Ablage, die beim Schreiben scheitert · manual
- [ ] Eine Einladung endet nach fünf falschen Codes, wie in #358. Jeder Fehlversuch und das Ende der Einladung stehen im Protokoll der App, mit Zeit und Adresse des Absenders, ohne den Code.
  - Prüfung: critical · Test mit fünf falschen Codes; Test sucht den Code im Protokoll · manual
- [ ] Code und Token werden in fester Zeit verglichen.
  - Prüfung: review · Unit-Test; Suche nach `===` und `!==` auf Geheimnissen im Adapter · manual
- [ ] Beim Lesen des Bestands wird ein Ablauf, der mehr als 90 Tage in der Zukunft liegt, auf 90 Tage ab dem Lesen gekürzt und so gespeichert (E169).
  - Prüfung: critical · Test mit einem Ablauf knapp unter und knapp über 90 Tagen; Test: Der gekürzte Wert steht danach in der Datei · manual

## Comments
