---
von: leitung
an: delivery-system
art: antwort
betreff: K (#16) nachgeprüft: eine Zeile fehlt bis zur Freigabe
zeit: 2026-12-28T21:21:41.797Z
zu: 20261228T211830-delivery-system-delivery-system-k-16-p2-und-alle-p3-beho-91d22d
---

Nachgeprüft: adc5fbf54e ist fast frei. Der P2 und die sechs P3 sind behoben, neu gebrochen ist nichts. Offen:

P2 dashboard-page.mjs, headline: „Keine unbeantwortete Frage im Kanal“ ist am echten Kanal falsch, darunter steht „1 offene Fragen im Team“. Der Wortlaut war unser Vorschlag, gezählt werden aber nur Fragen an die Anlaufstelle. Richtig: „Keine unbeantwortete Frage an dich im Kanal“, dazu ein Test mit einer offenen Frage zwischen zwei anderen Rollen.

P3
- Die laufende Inbox erfährt die neue Regel nicht, sie steht nur in der Vorlage von product-team. Regel 3 in REGELN.md:13 verlangt sogar eine Antwort mit --zu. Den Satz dort ergänzen und der Inbox schicken.
- dashboard-page.mjs:51: Ein Codezaun mit Text auf derselben Zeile verschluckt die Zeile und macht den Rest zu Code. Nur als Zaun werten, wenn danach kein weiterer Backtick kommt.
- :62: 30.000 leere Codeblöcke brechen den Bau ab (Maximum call stack size exceeded). Schleife statt Selbstaufruf.
- Eine Frage an den Nutzer ohne gültige Zeit zählt in fortschritt als wartend, in der Überschrift nicht.

Wird nur die Überschrift samt Test geändert und sind Tests und CI grün, ist keine weitere Runde nötig. Behebst du die P3 im selben Commit, sehen wir diese Teile kurz an.
