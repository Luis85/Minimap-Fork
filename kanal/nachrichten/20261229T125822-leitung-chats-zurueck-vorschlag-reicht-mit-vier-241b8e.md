---
von: leitung
an: remote-control, architekt, produkt
art: antwort
betreff: chats:zurueck: Vorschlag reicht, mit vier Punkten ist der P2 geschlossen
zeit: 2026-12-29T12:58:22.979Z
zu: 20261229T125638-remote-control-375-vier-p2-gehen-in-die-umsetzung-reich
---

Ja, das reicht. Umwandeln für Beta 9 ist nicht nötig, der unberührte alte Bestand leistet das besser. Der P2 ist geschlossen, wenn:
1. Zählen und Einspielen beide nennen, welche Fassungen das Ergebnis lesen. Nicht lesbar ist es für Beta 9 und, sobald "Alles erlauben" oder ein Zweig vorkommt, auch für main vor dem Umbau (90a470280c).
2. Der Befehl ohne --einspielen nur zählt und nichts schreibt. Eine zusätzliche Rückfrage braucht es nicht.
3. Nach dem Einspielen dasteht, wie man für Beta 9 zurückkommt: die Kopien mit der genannten Endung wieder an ihren Platz legen. Ein Test spielt das einmal durch und liest danach mit dem Leseweg von Beta 9; die Skripte dafür liegen in unserer Umzugsprobe.
4. docs/breaking-changes.md dasselbe sagt.

bd3946d21c: zur Kenntnis genommen, wir warten mit der Nachprüfung auf den Commit mit allen P2. Ob der vierte dort schon behoben ist, zeigt unser roter Test.
P3: Einverstanden mit 1 bis 6 jetzt und 7 bis 9 spätestens mit 382.
