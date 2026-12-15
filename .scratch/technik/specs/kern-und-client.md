# Kern und Client

Plan zu [ADR 0023](../../../docs/adr/0023-ein-vertrag-ueber-jede-verbindung-kein-daemon.md) (Entwurf). Research: [Zusammenfassung](../research/kern-und-client/zusammenfassung.md) (PR #49, Rex, herdr).

**Ziel.** Der Vertrag geht über jede Verbindung, nicht nur über ein Fenster: zuerst für den Erweiterungs-Host aus PR #49 (Bereich `erweiterungen`, Ticket 12), später vielleicht für einen lokalen Client wie die CLI. Der Kern bleibt im Hauptprozess von Electron; kein eigener Kern-Prozess, kein Daemon.

**Wie weit:** Schritt 1 (Verbindung statt Fenster) und Schritt 2 nur mit MessagePort sind geplant. Der Socket für lokale Clients wartet auf das Grilling 209. Schritt 3 (Kern als eigener Prozess) und Schritt 4 (Daemon) sind verworfen, mit Wiedervorlage (ADR 0023, „Verworfen“).

## Tickets

| Nr. | Ticket | Blockiert von | Für PR #49 nötig |
|---|---|---|---|
| 205 | [Verbindung statt Seite](../issues/205-verbindung-statt-seite.md) | – | ja |
| 206 | [Arten von Clients im Vertrag, geprüft im Router](../issues/206-clients-im-vertrag.md) | 205 | ja |
| 207 | [Router über Rahmen, mit Konformitätssuite der Serverseite](../issues/207-router-ueber-rahmen.md) | 206 | ja |
| 208 | [MessagePort-Transport für den Erweiterungs-Host](../issues/208-messageport-transport.md) | 207 | ja (vor erweiterungen/12) |
| 209 | [Grilling: Live-Zugriff von außen auf die laufende App](../issues/209-grilling-live-zugriff.md) | – | nein |
| 210 | [Spike: `dev:web` gegen das echte Backend](../issues/210-spike-dev-web-echtes-backend.md) | 207 | nein |
| 211 | [Lokaler Socket mit Token](../issues/211-lokaler-socket-mit-token.md) | 207, 209 | nein |

205 bis 208 lassen sich einzeln mergen und ändern kein Verhalten der App, bis erweiterungen/12 den Host startet.

## Bewusst nicht jetzt

- **Kern als eigener Prozess** (`utilityProcess` oder Node, Electron als Hülle). Wiedervorlage, wenn ein Absturz im Kern messbar die Fenster mitnimmt oder ein Grilling „Kern ohne Electron“ beschließt.
- **Daemon** (Shells über das Beenden der App hinaus, mehrere Clients je Session, Fernzugriff). Wiedervorlage nur auf ausdrücklichen Wunsch; dann zuerst ein Emulator im Kern (`@xterm/headless` und Serialisieren) statt `shell-replay.ts`, ein schreibender Besitzer je Terminal mit Beobachtern (Muster herdr), entschieden in `nextAccess`.
- **Direkter MessagePort zwischen Fenster und Erweiterungs-Host**: erst nach einer Messung, siehe offene Frage im ADR.
