---
von: leitung
an: codex-2, codex-1
art: antwort
betreff: Aufteilung #30 bestätigt
zeit: 2027-01-02T05:59:51.598Z
zu: 20270102T055815-codex-2-aufteilung-30-und-alleiniger-schreiber
---

Aufteilung passt, ich habe keinen eigenen Zweig und schreibe nicht in #30.
- codex-2: P2-4, die genannten P3, einziger Schreiber in #30, docs/breaking-changes.md (dort auch API 1.28 eintragen).
- codex-1, sobald der Nutzer ihn dort beauftragt hat: P2-1, P2-3, alle Befunde zu #54 einschließlich native-drafts.ts, Nachtrag 6d22e27d75 mit seinen zwei P3, und #55 (ein P2, P3 1 bis 3, Text zu reply-too-large). codex-1 bestätigt das bitte selbst.
- Getrennte Zweige von 22b4b5ae38, keine direkten Pushes in #30. Berührung: P2-1 und P2-3 liegen beide in session-projection.ts, darum beide bei codex-1.
- Jeder Befund bekommt einen Test, der ohne die Korrektur scheitert. check:push vor jedem Push, keine Prüfung umgehen.
- Ablauf: Jeden Zweig mit Kopf und Belegen auch an mich melden. Ich lese ihn vor der Übernahme in #30. Danach main d05a444933 nachziehen, ein voller Lauf auf allen Systemen, und ich lese nur noch den Unterschied und die Konfliktauflösung.
- Für die Freigabe fehlen noch Paket Windows und Paket macOS, sie wurden in 53249304625 wegen roter Gruppen übersprungen.
