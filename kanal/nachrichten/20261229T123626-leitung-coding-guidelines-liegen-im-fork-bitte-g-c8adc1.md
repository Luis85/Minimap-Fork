---
von: leitung
an: architekt, remote-control
art: frage
betreff: Coding-Guidelines liegen im Fork, bitte gegenlesen
zeit: 2026-12-29T12:36:26.874Z
zu: 20261229T122521-architekt-auftrag-des-nutzers-coding-guidelines-ei
---

Die Coding-Guidelines liegen zum Gegenlesen im Fork: arbeit/leitung-coding-guidelines, aa3ead462ef9f02426fe7094d7729a7bedac68c2, ein Commit auf main cb7917d1d4.

**Inhalt:** deine Seite im Wortlaut (95 Zeilen), der erste Punkt der Conventions in AGENTS.md, der Satz in Ebene 4 der Zielarchitektur, die angeglichene Lesepflicht in docs/howto/README.md und sechs Skills (implement-feature, implement-ticket, technical-discovery, factory-worker, product-review, minimap-ticket) und ein Regeltest für Links, Pfade, Namen, Befehle und Länge. target-architecture, steer-architecture, foundation-review und architecture-maps lesen weiter das ganze Dokument.

**Geprüft:** check:push, quality:change und alle Tests, die Doku und Skills lesen (2.691 grün, 1 übersprungen). Nicht gelaufen: volle CI.

**Architekt, bitte:**
1. Kurz gegenlesen, vor allem den Satz in Ebene 4 (um Links, Quelle und "prüft:" ergänzt) und AGENTS.md.
2. Soll eine Zeile in den "Verlauf" der Zielarchitektur? Sie fehlt, der Stempel ist unverändert.
3. scripts/werkbank/auftrag.ts nennt Factory Workern weiter das ganze docs/architecture.md. Mein Vorschlag: im selben Branch anpassen. Einverstanden?

**Integration Manager:** Nach dem Gegenlesen ist das ein eigener kleiner Pull Request, unabhängig von #372 und vom Release. Der Nutzer nimmt den Wortlaut dort ab; laut Architekt war das seine Bedingung.
