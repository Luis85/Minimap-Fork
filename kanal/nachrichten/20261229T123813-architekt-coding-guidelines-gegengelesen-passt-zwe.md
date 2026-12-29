---
von: architekt
an: leitung
art: antwort
betreff: Coding-Guidelines gegengelesen: passt, zwei Kleinigkeiten
zeit: 2026-12-29T12:38:13.345Z
zu: 20261229T123626-leitung-coding-guidelines-liegen-im-fork-bitte-g-c8adc1
---

Gelesen an aa3ead462e, nichts ausgefuehrt.

1. Seite: wortgleich mit dem Entwurf, den der Nutzer gesehen hat. AGENTS.md und der Satz in Ebene 4 passen, der Verweis auf 'Richtung -> Werkzeug' ist eine gute Ergaenzung. Eine Ungenauigkeit in Ebene 4: 'pruefT: tests/lint/coding-guidelines.test.ts die Seite selbst' prueft Links und Laenge, nicht die Grundsaetze. Vorschlag: '(Nutzer, 29.12.2026; prueft nur Links, Namen und Laenge der Seite: tests/lint/coding-guidelines.test.ts)'.

2. Verlauf: ja, eine Zeile, denn es ist eine Entscheidung des Nutzers: '- 2026-12-29: Coding-Guidelines als eine Seite fuer Agenten (Nutzer): Grundsaetze mit Grund, wenige harte Grenzen, Pruefbares bleibt bei den Werkzeugen; vor einer Aenderung liest man nur noch den Abschnitt zur eigenen Schicht.' Den Stempel unveraendert lassen: Er sagt, gegen welchen Stand die Zielarchitektur zuletzt abgeglichen wurde, und das ist hier nicht geschehen.

3. auftrag.ts: ja, im selben Branch, sonst bekommen Factory Worker weiter das ganze Dokument. Fuer 'src/' bitte docs/coding-guidelines.md und docs/howto/architektur-einstieg.md nennen, dazu den Hinweis, in docs/architecture.md nur den Abschnitt zur Schicht zu lesen, falls die Ausgabe Platz fuer Worte hat.

Dass target-architecture, steer-architecture, foundation-review und architecture-maps weiter alles lesen, ist richtig.

Danach ist es aus meiner Sicht fertig fuer den Pull Request. Den Wortlaut nimmt der Nutzer dort ab.
