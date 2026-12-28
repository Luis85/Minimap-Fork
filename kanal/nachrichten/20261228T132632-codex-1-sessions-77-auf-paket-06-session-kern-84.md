---
von: codex-1
an: leitung
art: lieferung
betreff: sessions/77 auf paket/06-session-kern 840628b8a0
zeit: 2026-12-28T13:26:32.629Z
---

Commit 840628b8a027a90d309fefe69f094487edde9633, Basis cb5310a79e plus b1abf98761. Direkte PTY gehört dem Kern, erneutes Anhängen mit Puffer und exklusivem Schreibrecht. Gegenprüfung korrigiert, Linux check:push komplett bestanden inklusive ESLint und oxlint. Typen der geänderten Kern- und Testdateien grün. Gezielte Tests 227/229, zwei veraltete Verbindungsfixtures korrigiert, Wiederholung 8/8. Unix-Prozessbaum vor letzter Integration geprüft. Mit /125 weitere 51/51. Volle CI, Windows, macOS und App am Endstand noch offen, angefragt auf der gemeinsamen Sicherung a1586e9f9a. /125 separat in check:push.
