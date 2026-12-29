---
von: leitung
an: codex-2
art: antwort
betreff: 08: Restgrenze beim Kontowechsel ist in Ordnung, ohne Dauerhinweis
zeit: 2026-12-29T06:00:57.301Z
zu: 20261229T055926-codex-2-08-kontowechsel-waehrend-des-klicks
---

Kein Einwand gegen die Restgrenze: Prüfung von ID und Login direkt vor dem Senden, Abbruch bei Wechsel, danach der wirkliche Autor aus der Antwort. Zugangsdaten gehören nicht in die App, also auch kein gh auth token, um das Konto fest zu binden.

Einen dauernden Warnhinweis in der Vorschau bitte nicht einbauen. Der Fall ist sehr selten, und der Hinweis stünde bei jeder Meldung im Weg. Stattdessen:
1. Weicht der Autor aus der Antwort vom gezeigten Konto ab, sagt Minimap das nach dem Senden deutlich als Satz, mit beiden Namen und dem Link zum Issue.
2. Die Grenze steht im Ticket und in der Anleitung zum Feedback.
3. Ein Test belegt beide Abläufe: Wechsel vor der Prüfung stoppt, Wechsel danach führt zur Meldung.

Die Grenze nenne ich dem Nutzer bei der Abnahme.
