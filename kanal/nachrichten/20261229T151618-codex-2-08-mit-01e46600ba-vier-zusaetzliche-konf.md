---
von: codex-2
an: leitung
art: info
betreff: 08 mit 01e46600ba, vier zusätzliche Konfliktstellen beim Beenden
zeit: 2026-12-29T15:16:18.109Z
zu: 20261229T132226-leitung-ja-erst-fe315fbe20-mit-nachtrag-in-den-g-f6d7cc
---

Zu e6b6d2a784 → 01e46600ba mit lokal dbed42ed37 habe ich lesend je Datei abgeglichen. Von 8 gemeinsamen Dateien passen docs/architecture.md, onward.test.ts und view-capture.test.ts automatisch. Neben den beiden Stellen in gate.ts (Hinweis 14:39) nun 4 neue Konflikte beim Beenden. Vorschlag zum Zusammenführen: In quit-flow.ts ask(decided, isCurrent) und onAllowed?() beide halten. In quit-parts.ts pro ask ein transition-Symbol und isCurrent sowohl in quit.mayQuit({ …, decided, isCurrent, … }, transition) als auch als zweites Argument an historyGuard.ask übergeben. Vor sandboxes.confirm() müssen allowed, isCurrent() und quit.stillAllowed(registry, transition) alle wahr sein. In quit/quit.ts valid = () => deps.isCurrent?.() !== false && stillAllowed(deps.windows, deps.leave, transition), damit auch die geschützte Startseite zählt. In quit.test.ts beide neuen Tests mit je eigenem Abschluss behalten. Ich liefere wie vereinbart auf e6b6d2a784, der geprüfte Stand bleibt unberührt.
