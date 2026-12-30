# 104: Eigene Chats bleiben, bis der Nutzer sie löscht

**What to build:** Das Register behält jeden eigenen Chat mit Herkunft und Konto. Die Grenze von 500 beendeten Einträgen gilt nur noch für gefundene fremde Sessions.

**Type:** task

**Blocked by:** 102

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 2 (davor) · Entscheidungen 374, 388

**Anforderungen:** A9, A28

`excessSessions` in `src/main/sessions/session-retention.ts` wirft ab 500 beendeten Einträgen die ältesten hinaus, gleich wem sie gehören; `retentionFloor` hält alte Verläufe vom Register fern. Kommt #369 vor diesem Paket nach `main`, rückt das Ticket an den Anfang: Sonst verliert Minimap bis dahin Herkunft und Konto alter Sessions.

Was „eigen“ ist, sagt heute kein Feld verlässlich: `background` in `session-register.ts` setzt `origin.source: 'app'`, dieselbe Angabe bekommt eine Session aus Claude Desktop (`originOfEntrypoint` in `src/shared/session.ts`), und `endedOrigin` entfernt `catalogStart` beim Ende.

## Abnahmekriterien

- [ ] Ein Eintrag sagt mit einem eigenen Feld, dass Minimap die Session gestartet hat. Jeder Startweg setzt es, es bleibt nach dem Ende.
  - Prüfung: critical · Test je Startweg: nativ, Hintergrund-Terminal, direkte PTY, Katalog, Handy, Autopilot, Workflow · manual
- [x] Kein eigener Chat fällt aus dem Register, auch nicht bei mehr als 500 beendeten und nicht durch eine Änderung an einem anderen Ordner.
  - Prüfung: critical · Test mit 600 eigenen und 600 gefundenen: alle eigenen da, von den gefundenen die 500 jüngsten · manual
- [x] Lässt sich bei einer alten Zeile nicht sagen, ob sie eigen ist, bleibt sie. Neu gefundene fremde Sessions verdrängen sie nicht.
  - Prüfung: critical · Test mit Zeilen aus einer Datei von vor diesem Ticket · manual
- [x] Die Grenzen für Einzelläufe (100) und beendete Shells ändern sich nicht; sie sind keine Chats.
  - Prüfung: standard · Bestehende Tests der Aufbewahrung laufen · manual
- [ ] Mit 5.000 eigenen Einträgen sind Laden, eine Änderung mit Speichern und `sessions.list` gemessen und im Kommentar mit Rechner und Werten genannt. Bremst das Schreiben den Hauptprozess spürbar, steht dort ein Vorschlag, keine stille neue Grenze.
  - Prüfung: review · Leistungstest mit erzeugten Daten, Werte im Kommentar · manual
- [x] Eine ältere App, die 102 kennt, liest die Datei; die Zeilen darüber hinaus wirft sie nach ihrer eigenen Regel hinaus. `docs/breaking-changes.md` nennt das.
  - Prüfung: standard · Test mit der alten Regel auf der neuen Datei; Eintrag im Dokument · manual

## Comments

- 2026-12-30: Mit einer Probe bestätigt, dann gebaut. Vorher nannte `excessSessions` bei 501 beendeten eigenen Einträgen den ältesten zum Entfernen. Neu ist das Feld `own` am Eintrag; die Grenze von 500 zählt nur noch gefundene fremde Sessions und Shells. Einen nativen Chat, den eine frühere Fassung hinauswarf, nimmt das Register wieder auf, sobald er in der Liste steht; Herkunft und Konto von damals fehlen dann, soweit sie nur dort standen.
- 2026-12-30, zum ersten Kriterium (offen): Getestet sind die gemeinsamen Wege: nativer Chat (`session-events.ts`), `beginStart` für jeden Start mit `claude --bg`, direkte PTY und Katalog. Dialog, Autopilot und Workflow gehen durch `startNewSession` und damit `beginStart`, das Handy durch den nativen Weg; das ist im Code gelesen, eigene Tests je Aufrufer gibt es nicht.
- 2026-12-30, zum fünften Kriterium (offen): Gemessen auf einem i5-1135G7 unter Linux, Median aus sieben Läufen. Mit 5.000 eigenen Einträgen (3,7 MB): Laden 86 ms, eine Änderung mit Speichern 82 ms. Mit 500 (0,4 MB): 6 ms und 23 ms. `sessions.list` ist nicht gemessen. 82 ms im Hauptprozess je Änderung sind spürbar. Vorschlag: beendete Einträge in eine eigene Datei legen, die nur beim Beenden, Löschen oder Umbenennen geschrieben wird. Eine neue Grenze gibt es nicht.
