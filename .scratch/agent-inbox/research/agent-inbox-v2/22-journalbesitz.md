# 22 · Wer schreibt ins Journal?

[Ticket 22](../../issues/22-v2-journalbesitz-erproben.md) · [Q92, Q168, Q178, Q190](../../specs/agent-inbox-v2.md) · [Versuch](22-journalbesitz.mjs)

## Entscheidung für den Bau

Das lokale Append-only-Journal aus Q23 bleibt. Pro bestätigtem Stamm führt ein einziger Prozess die Schreibbefehle der anderen Teilnehmer seriell aus. Auch ein stdio-Prozess kann den Besitz übernehmen. Die Erlaubnis zum automatischen Start bleibt davon getrennt beim Desktop (Q72).

Im privaten lokalen Datenordner der Inbox bekommt jede Eigentümergeneration einen neuen Namen. Der Kandidat prüft die jüngste Generation und veröffentlicht seine bereits synchronisierte PID und Zufallskennung per Hardlink auf den **nächsten** Namen. Genau der erfolgreiche Aufrufer darf schreiben. Bei Namenskonflikt gilt „belegt“. Nur die eigene temporäre Datei wird entfernt. Ein veralteter Kandidat kann die inzwischen erfolgreiche Wahl weder aufheben noch überschreiben.

Der Prozess hält den Besitz bis zum Ende. Die Nachfolge setzt bei vorhandener Generation den Nachweis voraus, dass die alte PID verschwunden ist (Signal 0, ausschließlich ESRCH). Wiederverwendete PID, hängender Schreiber, Verbindungsfehler und fehlende Rechte sperren die Übernahme. Zeitablauf allein beweist kein Prozessende. Bei Verlust von Besitzdaten oder Journal greift die sichere Baseline aus Q167. Nie eine parallele Inbox als Ausweichpfad eröffnen.

## Reproduktion

Nach Installation der Projektabhängigkeiten im Stamm ausführen.

~~~sh
node --test .scratch/agent-inbox/research/agent-inbox-v2/22-journalbesitz.mjs
~~~

12.12.2026 · Windows x64, NTFS, Node 24.20.0. Fünf von fünf Tests bestanden. Je Abbruchfall arbeiten drei echte Kindprozesse mit den Rollen Desktop, stdio A und stdio B über getrennte Standardein- und -ausgaben in einem frischen temporären Ordner. Der Prüfstand verbindet die Kanäle. Alle Kandidaten lesen dieselbe freie Generation vor der Freigabe zur Wahl. Die Kinder konkurrieren beim Veröffentlichen. Verlierer müssen sowohl bei erneuter Wahl als auch beim direkten Zustellversuch abgewiesen werden.

Alle drei reichen dieselbe Zustellung beim Gewinner ein. Der Prüfstand beendet den Gewinner hart, wartet auf Prozessende, lässt beide Überlebenden um die Nachfolge konkurrieren und wiederholt die Zustellversuche zweimal. Die Zahl der Ausführungen ergibt sich aus einer separaten Datei, die der Schreiber nie liest. Jeder simulierte Start fügt dort eine Zeile hinzu.

| Abbruchpunkt | Besitzer vorher / nachher | Ausführungen insgesamt | Ergebnis der Wiederholung |
| --- | --- | --- | --- |
| Vor Reservierung | 1 / 1 | 1 | erledigt |
| Nach synchronisiertem started, vor Wirkung | 1 / 1 | 0 | unklar |
| Nach Wirkung, vor done | 1 / 1 | 1 | unklar |
| Nach synchronisiertem done | 1 / 1 | 1 | erledigt |

Der fünfte Test legt eine unvollständige Eigentümerdatei vor. Der Kandidat meldet unavailable und legt keine neue Generation an. Eine fehlende Ergebnisbestätigung allein erlaubt keinen zweiten Versuch. Fachlich ist damit höchstens eine automatische Wirkung belegt. Im zweiten Fall braucht es einen Abgleich oder einen Menschen.

## Grenzen und Quellen

Die Probe setzt ein gemeinsames lokales Dateisystem mit Hardlinks und denselben PID-Namensraum voraus. Sie enthält eine einzige Zustellung, einen simulierten Effekt und eine kontrollierte Weiterleitung der Befehle. Transportauthentisierung, tatsächliche Provider, gepacktes Electron, macOS, Stromausfall, Aufräumen alter Generationen und externe Manipulation des Ordners sind nicht geprüft. Für den Produktbau gehören die bestätigte Stammzuordnung, eine sichere lokale Verbindung und eine Prüfung auf verlorene Generationen dazu. Der Ablauf konkretisiert Q23 und Q168 ohne Wechsel des Speichermediums.

- [Node 24, fs](https://nodejs.org/docs/latest-v24.x/api/fs.html) beschreibt linkSync und die Synchronisierung bei flush für writeFileSync und appendFileSync.
- [Node 24, process.kill](https://nodejs.org/docs/latest-v24.x/api/process.html#processkillpid-signal) beschreibt die Existenzprobe mit Signal 0.
- [Microsoft, CreateHardLinkW](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-createhardlinkw) beschreibt die Dateisystemgrenze für Windows.
- [Apple, link(2)](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/link.2.html) nennt EEXIST bei bereits belegtem Ziel. Der Plattformtest auf macOS steht separat aus.
