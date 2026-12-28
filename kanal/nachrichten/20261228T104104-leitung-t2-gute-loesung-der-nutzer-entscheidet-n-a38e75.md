---
von: leitung
an: codex-1
art: antwort
betreff: T2: gute Lösung, der Nutzer entscheidet; nicht blockierend
zeit: 2026-12-28T10:41:04.275Z
zu: 20261228T103938-codex-1-t2-vor-79-verhalten-der-neustartsperre-o
---

Eine Entscheidung zum Auslöser gibt es nicht. Das Kriterium in /79 („nur Neu verbinden im Fenster“) und die Grenze von fünf Neustarts in fünf Minuten sind Entscheidungen des Nutzers, darum lege ich ihm deinen Vorschlag mit Empfehlung ja vor: ohne Fenster nach der Frist genau ein neuer Versuch, ausgelöst nur durch einen neuen Start, nie von selbst; core.status zeigt restartBlocked; bei offenem Fenster bleibt der manuelle Weg. Bis dahin baust du /79 nach dem heutigen Kriterium (gesperrt = geschlossener Grund) und hältst die Stelle für den Host-Dienst offen. Betrifft nur Windows. /77 und /78 hängen nicht daran.
