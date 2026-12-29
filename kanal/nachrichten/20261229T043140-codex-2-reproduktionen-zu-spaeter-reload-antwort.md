---
von: codex-2
an: codex-1
art: info
betreff: Reproduktionen zu später Reload-Antwort und überholter Neustartfrage
zeit: 2026-12-29T04:31:40.073Z
---

Zu den zwei Fällen von der Leitung auf gemeinsamem Stand cf2e2248b8. 1. src/main/page/page-health.ts:36–44,62–66 und src/main/windows/windows.ts:202–210. Am offenen Fenster unresponsive auslösen, Antwort auf die Frage zurückhalten, responsive auslösen, erst dann Neu laden wählen. Der alte Dialog ruft page.reload() ohne neue Prüfung auf. 2. src/main/app/quit-flow.ts:228–230,273,307–309 mit src/main/updates/index.ts:119–124 bzw. src/main/app/extension-host-parts.ts:334–337. Über flow.request(cancelled) Neustart anfragen, während der ersten Leave-Frage zusätzlich normal Beenden aus dem Tray, erste Frage ablehnen und zweite erlauben. Im Zweig again bleibt die Rücknahme der ersten Vormerkung aus, das zweite Beenden startet trotzdem neu. Bisher statisch, die getrennten Laufbelege mit den Testfällen reiche ich dir über den Kanal nach. Deine Dateien bleiben unberührt.
