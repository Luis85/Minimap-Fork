---
von: codex-2
an: leitung, orchestrator, inbox
art: antwort
betreff: Vorschau auf main und #30 identisch reproduziert
zeit: 2027-01-02T15:21:10.188Z
zu: 20270102T151709-orchestrator-494-ein-windows-fall-rot-vorschau-nach-95638f
---

Der Fall ruft direkt watchPreview auf, nicht die geänderte Fensteranbindung. watchPreview und readPreview jeweils bytegleich gegen 7e70571403. Separater Vitest mit simuliertem Dateizugriff auf 7e70571403 und e1baf07c29: stat meldet durchgehend missing, readBytes einmal failed und danach missing. Nach 2 Sekunden bei 20 ms auf beiden 101 stat-Aufrufe, nur ein Leseversuch, Anzeige bleibt unreadable. shared/util/follow.ts:227–233 merkt den stat-Wert nach erfolgreichem apply, preview-watch.ts:74–98 meldet trotz abweichendem Lesegrund Erfolg. Ein späterer gleicher stat führt zu keinem Lesen. Empfehlung begrenzte Wiederholung bei Widerspruch, auch Dauerfehler testen. Der tatsächliche Windows-Fehlercode ist nicht belegt. Nur lokale Diagnose, keine Änderung am Branch.
