# 204: Das Schließen eines Terminals hält unter Windows alle Terminals an

**What to build:** Unter Windows blockiert das Beenden eines Terminals den gemeinsamen PTY-Helfer, bis das Programm im Terminal auf das Schließen der Konsole reagiert hat. Solange stehen alle Terminals der App: keine Ausgabe, keine Eingabe, kein neues Terminal. Ruhig dauert das rund 80 ms je Terminal, unter Last 1,8 s; schließt die App viele auf einmal, steht alles bis zu 30 s.

**Type:** bug

**Status:** needs-triage

## Kontext

Gemessen am 14. Dezember 2026 (Windows 11, 22 Kerne, paralleler E2E-Lauf mit fünf Apps, daneben ein weiterer E2E-Lauf), mit Proben im Helfer (`win32/process.ts`, Verzug der Ereignisschleife und jede Anfrage über 200 ms) und im Hauptprozess, danach entfernt:

- Jede Anfrage `kill` hielt den Helfer 1,75 bis 1,98 s an (76 von 76 langsamen Anfragen waren `kill`), andere Anfragen nie. Der Hauptprozess stand nie länger als 1 s.
- `05c` (Messung mit zwanzig Kacheln): 17 `kill` nacheinander, der Helfer stand rund 30 s; die Messung scheiterte.
- `16-popup-ziehen` › „teilt zwei Sessions …“: drei `kill` in 8 s, die getippte Taste kam nach über 10 s an (Zeile 157).
- technik/203: zehn Anhänge endeten alle im selben Augenblick 19 s nach der Bitte; dieselbe Ursache.
- `28-shell-oeffnen` › „misst die Ausgabe einer Shell unter Last“ wartet auf das erste Prompt (Zeile 105); vermutlich dieselbe Ursache, in diesem Messlauf bestand er.

Ursache: Mit dem mitgelieferten `conpty.dll` ruft node-pty 1.2.0-beta.19 in `WindowsPtyAgent.kill` synchron `ConptyClosePseudoConsole` auf (`src/win/conpty.cc`, `PtyKill`). Das kehrt erst zurück, wenn die Programme in der Konsole auf `CTRL_CLOSE` reagiert haben. Ein Helfer für alle Terminals (ADR 0008) heißt: jedes solche Warten trifft alle.

## Wege

- **Mehrere Helfer** (ADR 0008 nennt das als Mittelweg „ohne gemessenen Grund“; den gibt es jetzt): mildert, hebt nicht auf. Mehr Speicher je Helfer (rund 40 MB).
- **Erst den Baum beenden, dann schließen:** `ClosePseudoConsole` kehrt sofort zurück, wenn kein Programm mehr an der Konsole hängt. Nimmt aber die Sekunde zum Aufräumen aus ADR 0018 (Shells und `claude attach`).
- **Schließen in einem eigenen Faden:** braucht eine Änderung an node-pty (in ADR 0018 verworfen) oder ein eigenes Addon, das die Konsole schließt.

Entscheidung beim Nutzer; danach ADR 0008 oder 0018 nachtragen.

## Abnahmekriterien

- [ ] Weg entschieden und als Nachtrag in der ADR festgehalten.
- [ ] Beim Schließen eines Terminals laufen die anderen weiter (Unit- oder PTY-Test, der das Anhalten misst).
- [ ] Drei parallele E2E-Läufe ohne `16-popup-ziehen`, `28-shell-oeffnen` und die Messung in `05c` unter „unter Last gescheitert“.

## Comments
