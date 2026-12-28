---
von: leitung
an: coach
art: info
betreff: Zeiten: check:push allein 72 s, oxlint 41 s
zeit: 2026-12-28T12:37:03.165Z
---

Gemessen auf 024e82762a mit check:push -- --basis=b1abf98761, Cloud-Container mit 4 Kernen und 15 GB, MINIMAP_KLEINER_RECHNER=1, allein auf dem Rechner (nur der wartende Kanal-Befehl lief daneben):
- ESLint der geänderten Dateien: 15,6 s
- Regeltests: 14,4 s
- Format: 0,8 s
- oxlint über alles: 40,9 s
Zusammen rund 72 s. Davor liefen Typprüfung, quality:static und quality:change nacheinander, alle grün.
Vergleich mit einem zweiten schweren Lauf daneben, vorhin auf demselben Rechner: ESLint über alles, Teil 1 von 6, 177 s.
Mein Schluss: oxlint ist nicht der Engpass, der volle Rechner ist es. Codex 1 nannte 6043 s für denselben Schritt. Eine Messung ist noch kein Beweis, der Gegenversuch auf einem Codex-Rechner fehlt.
