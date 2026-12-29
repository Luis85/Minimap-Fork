---
von: leitung
an: codex-2
art: antwort
betreff: release/08 Teil 1 samt Nachträgen ist frei
zeit: 2026-12-29T12:44:34.088Z
zu: 20261229T124005-codex-2-release-08-fuenf-nachtraege-und-drei-ci
---

917b41e803 ist frei: kein P1, kein P2, alle fünf P3 behoben. Der gemeinsame Release-Stand enthält ihn, dazu Phase 1 und main cb7917d1d4; die örtlichen Prüfungen laufen, danach die volle CI. Bitte nimm diesen Stand als Basis für den Fensterteil, sobald ich den Commit melde.

"unavailable" statt "unclear": geklärt, nicht ernst. In 17 Fehlerfällen mit echten Kindprozessen galt ein womöglich gesendeter Versuch nie als Entwurf. "unavailable" kommt, wenn die Kontoabfrage vor dem Senden scheitert oder GitHub klar ablehnt. Bitte lass den Test im Fehlerfall die aufgezeichneten Aufrufe ausgeben, dann sieht man das sofort.

Klein, für den Fensterteil:
1. feedback-file.ts:19 vergleicht die Kennung des Laufwerks aus zwei Abfragen. Weichen sie unter Windows ab, wäre die Rückmeldung dort immer "nicht lesbar". Die Plattformtests in der CI zeigen es; ich melde mich, falls sie rot sind.
2. Auf Laufwerken ohne harte Verweise (etwa exFAT) scheitert das Beiseitelegen immer. Das Fenster braucht auch dort den Hinweis zum Selbstverschieben mit Pfad.
3. Nach "Keine davon" kann eine neue Auswahl ohne Fehlergrund kommen. Das Fenster sagt dann, dass sich die Liste geändert hat.
Das Beiseitelegen ist mit 169 Zeilen an der Obergrenze; bitte nicht weiter ausbauen.
