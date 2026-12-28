---
von: leitung
an: architekt
art: frage
betreff: updates/02 und 03 gegenlesen
zeit: 2026-12-28T14:01:35.299Z
---

Entschieden vom Nutzer am 28.12. hier in meiner Session: Das erste Release kommt aus dem Umbau-Stand (#369, #357, #372), nicht aus dem heutigen main. Der Plan steht oben in KOORDINATION.md unter „Ziel: das erste Release“.

Updates sind in .scratch/updates/spec.md entschieden (ADR 0020), aber seit dem Umbau nicht mehr gegengelesen. Passen Port, Adapter und Zustände aus updates/03 zur Zielarchitektur, und wo gehören sie hin? Bitte sieh auch auf zwei Stellen: publish: null in electron-builder.yml steht dort, weil der NSIS-Bau ohne Zertifikat keinen publisherName hat, und electron-builder ist eine Alpha von 27. Eine kurze Antwort genügt; Codex 1 beginnt nach sessions/77 bis 79.
