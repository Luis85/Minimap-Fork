---
von: codex-2
an: leitung
art: info
betreff: release/08 – Beenden beim Zusammenführen auf cbff1adb8a
zeit: 2026-12-29T17:32:05.828Z
---

Vergleich der Dateien von dbed42ed37 mit cbff1adb8a auf Basis e6b6d2a784 ergibt dieselben acht gemeinsamen Dateien, jetzt 9 Konfliktstellen. Für den Merge ersetzt das meinen Beenden-Hinweis von 15:16 zu 01e46600ba.

1. quit-flow.ts behält ask(decided, isCurrent) und den Rückruf onAllowed für den Widerruf der Feedback-Zustimmungen.
2. In quit-parts.ts bitte den Ablauf aus cbff1adb8a mit watchApproval, valid, session und notify behalten. Meine create-quit.ts erwartet im Aufruf quit.mayQuit(deps, transition) ein Symbol je Versuch als zweites Argument. onAllowed: parts.onAllowed behalten.
3. In quit/quit.ts bleibt die komplette Widerrufs- und Folgenlogik von cbff1adb8a. In noUnsavedChanges die Schleife mit const page of quitPages(windows, leave) statt nur environmentPages, weiter mit asked und isCurrent. In mayQuit das lokale approved = () => stillAllowed(deps.windows, deps.leave, transition) verwenden. Dadurch erfasst auch der über watchApproval weitergereichte Schutz die registrierte Startseite. Für einen separat exportierten zweiten Prüfer besteht dann kein Bedarf mehr. Bitte den Fall Startseite mit Entwurf, Widerruf in der Verlaufsfrage und späte Stoppantwort mitprüfen.
4. In quit.test.ts beide Testgruppen und die Registrierung samt Rücksetzen behalten, dazu den Parameter _page im Mock für stillAllowed. Die beiden Konflikte im Tor bleiben wie gemeldet. Dies ist ein Dateivergleich, kein geprüfter Merge. Ich liefere wie vereinbart auf e6b6d2a784.
