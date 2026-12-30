# Server als Engine

Der Minimap Server ist der Kern. App, CLI, Terminals, Handy und Agenten sind seine Clients. Er läuft mit Menü im Terminal oder im Hintergrund, mit und ohne App. Grundlage: Gespräch mit dem Nutzer am 30.12.2026, [ADR 0071](../../../docs/adr/0071-der-server-ist-die-engine.md).

## Anforderungen

- **A1** · muss · Clients verbinden sich über mehrere Wege mit demselben Server. · Quelle: Nutzer am 30.12.2026
- **A2** · muss · Startet die App, läuft der Server; er ist ihre Engine. · Quelle: Nutzer am 30.12.2026
- **A3** · muss · Die CLI startet ihn ohne App, interaktiv oder im Hintergrund. · Quelle: Nutzer am 30.12.2026
- **A4** · muss · Menschen, Entwickler und Agenten finden eine klare, gleichbleibende Bedienung. · Quelle: Nutzer am 30.12.2026
- **A5** · muss · Gemeinsame Terminals bauen auf dem Server auf; ein Terminal ist ein Client. · Quelle: Nutzer am 30.12.2026

## Bedienung

| Befehl | Wirkung | Braucht einen Menschen am Terminal |
| --- | --- | --- |
| `minimap serve` | startet mit Menü | nur mit `--remote` |
| `minimap serve --background` | startet im Hintergrund, kehrt zurück, sobald er bereit ist | nur mit `--remote` |
| `minimap console` | öffnet das Menü am laufenden Server | ja |
| `minimap status` | läuft er, seit wann, wie gestartet, was hält ihn | nein |
| `minimap logs` | zeigt das Protokoll, mit `--follow` mitlaufend | nein |
| `minimap stop` / `restart` | beendet ihn oder startet ihn gleich wieder | ja |
| `minimap terminal` | startet eine Shell im aktuellen Ordner und verbindet sich | ja |
| `minimap attach` | verbindet sich mit einer laufenden Shell | ja |

## Entscheidungen

Vom Nutzer am 30.12.2026 angenommen („accepted“).

1. **Der Server ist die Engine**, alles andere ist Client. Je Profil läuft einer.
2. **Zwei Betriebsarten:** interaktiv und Hintergrund, beide aus der CLI. Die App startet ihn von selbst, sonst startet ihn kein Befehl.
3. **Wer ihn startet, beendet ihn** (ADR 0071). Laufende Arbeit warnt vorher.
4. **`minimap console` darf koppeln und Rechte geben**, an jedem interaktiven Terminal, nie aus einer Agenten-Session.
5. **Reihenfolge:** erst die Bedienung, dann die Terminals, dann der eigene Prozess ohne Electron. Die Befehle ändern sich dabei nicht.
6. **Terminals:** Der Server hält die Shells ([Gemeinsames Terminal](gemeinsames-terminal.md)). Auch das Fenster der App zeigt sie.

## Offen

- **Endet der Server mit der App?** Nach Entscheidung 3 ja, wenn die App ihn startete. [376](../issues/376-remote-control-laeuft-immer-ueber-den-server.md) hält vom 29.12.2026 fest, dass er weiterläuft, wenn die App beendet wird. Vorschlag: Er läuft weiter, solange Remote Control eingeschaltet ist, sonst endet er mit der App.

## Reihenfolge

| Schritt | Tickets |
| --- | --- |
| Bedienung | [510](../issues/510-server-im-hintergrund.md), [511](../issues/511-status-protokoll-neustart.md), [512](../issues/512-minimap-console.md), [513](../issues/513-schnittstelle-fuer-entwickler-und-agenten.md), 376 (die App startet den Server) |
| Terminals | 478, 479, 480, [514](../issues/514-fenster-zeigt-gemeinsame-shells.md), 481 |
| Eigener Prozess | [515](../issues/515-kern-ohne-electron-zuschneiden.md) |

Verwandt: 366 (Dienst des Systems mit Neustart und Updates), 377 und 378 (Server in der App sehen und einstellen).

## Nicht enthalten

Zugriff über das Internet, mehrere Server je Profil, Start durch Agenten.
