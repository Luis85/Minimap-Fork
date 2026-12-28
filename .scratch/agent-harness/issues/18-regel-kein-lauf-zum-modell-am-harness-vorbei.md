# 18: Regel: Kein Lauf zum Modell am Harness vorbei

**What to build:** Eine Lint-Regel oder ein Grenztest stellt sicher, dass außerhalb des Harness kein Modul einen Adapter zu einem Modell ruft.

**Type:** task

**Blocked by:** 13, 14

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 72

**Anforderungen:** A6

## Abnahmekriterien

- [ ] Importiert ein Modul außerhalb des Harness `CliCalls`, einen nativen Adapter oder `OllamaApi` für einen Lauf zum Modell, scheitert die Prüfung.
  - Prüfung: standard · Regeltest unter `tests/lint/` mit gutem und schlechtem Fall · manual
- [ ] Terminal-Sessions und CLI-Sessions im Hintergrund sind als Ausnahme benannt (A8, E72).
  - Prüfung: review · Liste in der Regel mit Verweis · manual
- [ ] `docs/architecture.md` nennt die Regel in der Tabelle der Prüfer.
  - Prüfung: standard · Zeile in der Tabelle · manual

## Comments

### 27.12.2026 · Aufrufstellen

- `adc4e0c97e` und `4b12fd4314`: Der Grenztest prüft den Hauptprozess auf Adapterimporte und direkte Zugriffe auf Modellmethoden. Die in A8 und E72 genannten Terminal- und Hintergrundaufrufe sind einzeln aufgeführt. Die Prüfung wertet die Syntax aus. Sie führt keine fremden Module aus.
- Vor der Umstellung blieb im Bestand allein `studio-assistants/model-proposals.ts` rot. `5c616138ac` bindet diesen Aufruf an einen isolierten Assistentenlauf mit Prüfung der Einwilligung und der Kontofreigabe. Die Git- und Studio-Erweiterungen erhalten keinen allgemeinen Zugang zum Sessionregister.
- Linux mit Ersatzanbietern. 36 Tests zum isolierten Port und 27 Grenztests grün. Keine echte Modellabfrage. Paketprüfung offen.
- `2640dac335` ergänzt die Gegenproben zu Kontowahl, Klammerung, Typzusätzen und berechneten Methodennamen. Einschließlich der Prüfung des Bestands sind 36 Grenztests grün.
- Der zweite Prüfdurchgang fand zwei Wege über Typzusicherungen und umbenannte Eigenschaften. Fünf Gegenproben decken direkte und zwischengespeicherte Zugriffe ab. Der erste Lauf über den Bestand überschritt unter Last die 30 Sekunden. Nach Zusammenlegen der Durchläufe bestanden alle 41 Fälle mit derselben Frist.
- Nachprüfung 17:38 UTC. Die Typprüfung nutzt den bestehenden TypeScript-Prüfer, um Portmethoden auch hinter Typalias, Vererbung, Kontowahl und später Zuweisung zu erkennen. Der Grenztest erfasst zusätzlich feste CLI-Wege, Programmstarts und Wiederexporte. Die Prüfung deckt statisch erkennbare Zugriffe ab. Terminal, Hintergrund-CLI und Steuerbefehle sind in der Architektur abgegrenzt.

### 28.12.2026 · Grenzen der Prüfung und Wiederaufnahme

- Ein eigener Strukturtyp in einer Hilfsfunktion kann die Herkunft der Portmethode verdecken. Modellzugriffe über `exec`, `fetch` oder einen noch nicht eingetragenen Port erkennt die Regel nicht zuverlässig. Die Gegenprüfung folgt solchen Aufrufen bis zum Anbieter und ergänzt neue Modellports samt Gegenprobe.
- Für fremde Prozesse liest Minimap unter Linux die Boot-Kennung und den Startzeitpunkt aus `/proc`. Unter macOS und Windows fehlt dieser Nachweis für eine wiederverwendete fremde PID. Das gilt auch bei gesperrtem Zugriff auf `/proc` oder bei alten Einträgen ohne Startkennung. Solange die PID belegt ist, kann ein verwaister Einzelturn dann weiter als offen erscheinen. Eine starre Frist könnte einen tatsächlich laufenden Turn fälschlich abschließen. Für die eigene PID vergleicht Minimap auch auf diesen Systemen den Prozessstart.
