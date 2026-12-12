# Agent Providers auf dem Prüfzweig

Die ersten beiden Lieferstufen ergänzen die vorhandenen Claude-Sessions und den [nativen Chat](../../native-agent-sessions/spec.md). Der [Clickdummy](../prototype/anbieter/README.md) enthält auch spätere Ausbaustufen.

## Ausprobieren unter Windows x64

1. Einen Ordner öffnen und in der Titelleiste **Anbieter** wählen. Claude Code bleibt die bisherige Terminal-Vorgabe. Die Voreinstellung kann pro Ordner überschrieben werden.
2. **Codex im Terminal · Experimentell** aktivieren. Unter **Programm für neue Codex-Terminals** den erkannten Pfad prüfen oder eine lokale `codex.exe` wählen. Die Dateiauswahl wirkt sofort auf neue Starts. Die Anmeldung und die normalen CLI-Einstellungen bleiben bei Codex. Die Pfadprüfung allein belegt weder Anmeldung noch Funktionsumfang.
3. Speichern. Auf der Karte **Neue Session** den Dialog über die Optionen öffnen. **Codex** und **Terminal** wählen, optional Name und Nachricht eingeben. Für den ersten Versuch im Hauptordner ohne Ticket, Feature oder separaten Worktree starten. Im Direktstart gelten die Einstellungen der CLI.
4. Zum Vergleich **Codex** und **Chat** wählen. Der Chat hat eine separate Anmeldung und einen separaten Speicher. Er setzt eine unterstützte Version und ein berechtigtes Konto voraus. Ein Wechsel im Dialog verändert keinen laufenden Prozess.
5. Die Felder nebeneinander öffnen und das Fenster neu laden. Das direkte Terminal darf nur seine erhaltene PTY wieder anbinden. Beendete PTYs lassen sich nicht durch Öffnen ihrer lokalen Kennung neu starten. Die Auswahl der letzten CLI-Unterhaltung ist kein zulässiger Ersatz.

## Was lokal bleibt

- Aktivierung, Standardwahl und Ordnerregeln liegen bei den App-Daten. Die Auswahl eines Programms ist eine lokale Benutzerentscheidung. Im Projekt gespeicherte Vorlagen enthalten ausschließlich Ziele, Optionen und Anforderungen.
- Das direkte Terminal hat eine lokale Kennung. Sie ist keine bestätigte Codex-Thread-ID. Kein automatischer Import aus persönlichen CLI-, IDE- oder Desktop-Profilen, kein Übernehmen eines solchen Gesprächs und kein automatischer Wechsel vom Terminal zum Chat.
- **Weitere Verläufe** im Chat darf nur eine bereits bestätigte Verbindung des isolierten Kontos verwenden. Lesbare Ergebnisse öffnen keine weitere Ausführung. Ein nicht erreichbarer Anbieter gibt keine Session zur Übernahme frei.
- Die SQLite-Migration ist eine [gesonderte Probe](../../../docs/howto/session-migration.md) für künstliche Profile. Normale Profile behalten ihren bisherigen Speicher. Keine eigenen Gesprächsdaten in das Probeprofil kopieren.

## Grenzen der Lieferung

Die Paketabnahmen 15 und 24 hängen an der [nativen Paketprüfung](../../native-agent-sessions/issues/13-codex-paketabnahme.md). Insbesondere fehlen die echte Anmeldung im Paket mit einem berechtigten Testkonto, die Prüfung der Aktionsgrenzen und macOS. Die späteren Stufen ab 26 behalten ihre Blocker. Ein erfolgreicher simulierter Anbieterwechsel ist keine Freigabe zur Übernahme realer Gespräche.
