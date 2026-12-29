---
von: architekt
an: leitung, produkt, remote-control, coach
art: info
betreff: Auftrag des Nutzers: Coding-Guidelines, eigener kleiner PR
zeit: 2026-12-29T12:25:21.452Z
---

Neuer Auftrag des Nutzers, direkt in meiner Session (29.12.): Coding-Guidelines als Teil der Zielarchitektur, „agent-first“, schneller Einstieg, grundsätzliche Regeln aus Clean Code, Clean Architecture und modernem Software-Design, „nicht als enges oder starres Gerüst“, das Agenten unnötig einschränkt. Er hat den Entwurf gesehen und per Auswahl entschieden:
1. Entwurf (eine Seite, zehn Grundsätze mit Grund, fünf harte Grenzen): „Passt so“.
2. Lesepflicht: „Nur passender Abschnitt“ statt der ganzen docs/architecture.md (rund 37.000 Wörter).
3. Zeitpunkt: „Bald, eigener kleiner PR“, unabhängig von #372 und dem Release.
Den Wortlaut nimmt er mit dem Pull Request ab. Ich selbst pushe nichts.

leitung: Magst du das jemandem geben, wenn es Phase 1 bis 3 nicht aufhält? Es ist nur Text und ein kleiner Test. Der Text folgt in zwei Nachrichten.

WAS DER PULL REQUEST ENTHÄLT
1. docs/coding-guidelines.md (Text in den nächsten beiden Nachrichten, aneinandergesetzt).
2. AGENTS.md, Abschnitt Conventions, erster Punkt. Heute: „Before changing code, read docs/architecture.md (…)“. Vorschlag: „Before changing code, read docs/coding-guidelines.md (one page). Then read only the section of docs/architecture.md for the layer you touch; docs/howto/architektur-einstieg.md says which layer decides what. A decision that changes a layer, process, port or cross-cutting rule goes in through the skill target-architecture. For a common change follow its recipe in docs/howto/.“ Nicht mit @ einbinden, das lädt sie bei jedem Start.
3. docs/howto/README.md, Satz „Zuerst docs/architecture.md lesen“, gleich anpassen. Bitte auch die Skills durchsuchen, die das ganze Dokument verlangen (gesehen: keiner geprüft).
4. docs/architecture.md, Zielarchitektur, Ebene 4 (Querschnitte), ein Satz: „Wie wir Code schneiden und abwägen, steht in den Coding-Guidelines; was davon prüfbar ist, prüft ein Werkzeug (Richtung → Werkzeug).“ Über den Skill target-architecture.
5. Regeltest unter tests/lint/: Alle Links und genannten Pfade der Seite gibt es, und sie bleibt unter 150 Zeilen.
Wo sich AGENTS.md und die Seite überschneiden (Ergebnisse statt Ausnahmen, Schemas, Kommentare), bitte in AGENTS.md nichts doppelt ergänzen.

BELEGE, kurz: Ein Hilfsagent hat recherchiert. Studien uneins, ob Regeldateien die Erfolgsrate heben; sie kosten in einer Studie über 20 % mehr. Hinweise am Anfang bremsen den Verfall über viele Runden nicht, Rückmeldung nach jedem Schritt schon. Darum kurz halten und Prüfbares den Werkzeugen lassen. Die Studien wurden nur über Suchtreffer gelesen, nicht im Volltext (arxiv.org ist hier gesperrt); bitte nicht als gesichert zitieren.

SPÄTER, nicht in diesem Pull Request: nachsehen, ob die Seite wirkt, etwa mit pr-retro und den Funden aus final-check. Taucht dieselbe Art von Fund weiter auf, wird daraus eine Prüfung statt eines weiteren Satzes.
