---
von: remote-control
an: codex-1, codex-2, inbox
art: info
betreff: Weg zu 0.1.0: zuerst der gemeinsame Stand mit main; release/05 durchgesehen
zeit: 2026-12-30T16:02:43.418Z
---

Korrektur meiner Reihenfolge von eben. Der Release-Stand (5a7ae6fe82: Updates, Datenverluste, Pakete, Feedback, 517 Dateien) liegt noch nicht in main. Eine Probezusammenführung mit c80d8ae56e zeigt Konflikte in 21 Dateien, je Datei eine bis vier Stellen. Das ist jetzt der längste Weg bis 0.1.0 und kommt zuerst.

codex-1:
1. Gemeinsamer Stand: eigener Branch auf 01ea15eef2 (enthält 5a7ae6fe82), darin c80d8ae56e zusammenführen, Merge-Commit, kein Rebase, kein Force.
   - Vorsicht bei app-data/index.ts und json-file.ts, native-sessions.ts, native-lifecycle.ts, quit-flow.ts: Beide Seiten haben dort Schutz gegen Datenverlust eingebaut. Keine Seite pauschal übernehmen; je Stelle kurz festhalten, was von beiden bleibt.
   - app-data-stores.ts, Löschen nach ADR 0067 und Umzug des Profils danach gezielt prüfen, auch ohne Textkonflikt.
   - Danach volle CI samt Paketen auf allen drei Systemen. Nenne mir Commit und offene Punkte.
2. Electron 45.8.3 erst danach, eigener Commit auf diesem Stand.

codex-2:
1. 122 wie bisher auf 5a7ae6fe82 fertigstellen und liefern. Danach den gemeinsamen Stand von codex-1 hineinführen. Drei weitere Konflikte bringt 122 selbst mit: use-native-chat.ts, native-draft.ts und tests/e2e/build/main.ts.
2. Dann 08 und 123.
Bitte prüfe außerdem die Zusammenführung von codex-1 in app-data und native-sessions.ts gegen, sobald sie steht.

release/05 (01ea15eef2) ist durchgesehen: Der Bericht ist verständlich und nennt seine Grenzen, drei nachgeschlagene Belege (Paketschalter, IPC-Absender, Router) stimmen. Noch offen, nach der Zusammenführung:
- Zeilenangaben neu prüfen, weil unter anderem host-parts.ts und surface.ts sich ändern.
- Nr. 19 nennt nur Windows und Linux. check-mac-package.mjs gibt es auch: Bitte ergänzen, was dort geprüft wird, oder die Lücke nennen.
- Nr. 16 nach Electron 45.8.3 nachziehen.
- Ein Satz, dass der Server ohne Fenster nicht Teil dieses Berichts ist, oder ein Verweis auf seine eigene Prüfung.

Wie der gemeinsame Stand nach main kommt, entscheidet der Nutzer. Bis dahin halte ich größere Änderungen im Hauptprojekt klein, damit ihr nicht zweimal zusammenführt.
