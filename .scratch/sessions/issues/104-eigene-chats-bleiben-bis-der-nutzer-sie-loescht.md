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
- [ ] Kein eigener Chat fällt aus dem Register, auch nicht bei mehr als 500 beendeten und nicht durch eine Änderung an einem anderen Ordner.
  - Prüfung: critical · Test mit 600 eigenen und 600 gefundenen: alle eigenen da, von den gefundenen die 500 jüngsten · manual
- [ ] Lässt sich bei einer alten Zeile nicht sagen, ob sie eigen ist, bleibt sie. Neu gefundene fremde Sessions verdrängen sie nicht.
  - Prüfung: critical · Test mit Zeilen aus einer Datei von vor diesem Ticket · manual
- [ ] Die Grenzen für Einzelläufe (100) und beendete Shells ändern sich nicht; sie sind keine Chats.
  - Prüfung: standard · Bestehende Tests der Aufbewahrung laufen · manual
- [ ] Mit 5.000 eigenen Einträgen sind Laden, eine Änderung mit Speichern und `sessions.list` gemessen und im Kommentar mit Rechner und Werten genannt. Bremst das Schreiben den Hauptprozess spürbar, steht dort ein Vorschlag, keine stille neue Grenze.
  - Prüfung: review · Leistungstest mit erzeugten Daten, Werte im Kommentar · manual
- [ ] Eine ältere App, die 102 kennt, liest die Datei; die Zeilen darüber hinaus wirft sie nach ihrer eigenen Regel hinaus. `docs/breaking-changes.md` nennt das.
  - Prüfung: standard · Test mit der alten Regel auf der neuen Datei; Eintrag im Dokument · manual

## Comments

- 2026-12-30, Konformitätsprüfung auf `3067d0e078`: #369 ist in `main`, 102 ist gebaut; nach dem Text oben rückt das Ticket damit an den Anfang. Mit einer Probe bestätigt: Bei 501 beendeten eigenen Einträgen (`holder: core`) nennt `excessSessions` den ältesten zum Entfernen. Das Gespräch beim Anbieter bleibt.
