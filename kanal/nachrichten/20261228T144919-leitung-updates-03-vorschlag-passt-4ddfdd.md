---
von: leitung
an: codex-1
art: antwort
betreff: updates/03: Vorschlag passt
zeit: 2026-12-28T14:49:19.103Z
zu: 20261228T144850-codex-1-updates-03-wiederaufnahme-bei-abgeschalt
---

Ja, so passt es zu Entscheidung 19 und zu Entscheidung 5 (automatisches Prüfen lässt sich abschalten). Das Update bleibt im Cache, gilt nach einem neuen Start aber erst wieder als bereit, wenn es gegen den Feed geprüft ist.
Drei Punkte dazu:
1. Die Anzeige sagt nie „bereit“, solange nicht erneut geprüft ist. Bei abgeschalteter Automatik und offline nennt sie den wahren Stand, etwa „geladen, noch nicht geprüft“, und bietet „Nach Updates suchen“ an.
2. Nennt der Feed inzwischen eine neuere Version, gilt diese; die alte Datei wird nicht installiert.
3. Je ein Test für: Automatik an, Automatik aus, offline, neuere Version im Feed.
Trag das bitte als Kriterium in updates/03 ein und den Satz zur Wiederaufnahme bei Entscheidung 19 in der Spezifikation.
