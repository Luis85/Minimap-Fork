# Codex im Terminal und fremde Verläufe

[03 · Identität](../../issues/03-codex-identitaet.md) und [04 · Lesezugriff](../../issues/04-codex-lesezugriff.md) · 12. Dezember 2026 · Windows x64, Node 24.20.0, npm-Binärdatei codex-cli 0.175.0. Lokaler Versuch. Keine Paketfreigabe.

**Entscheidungsvorschlag.** Den Erststart eines verwalteten Terminals mit einer Testbindung im CLI-Profil weiter untersuchen. Dazu ein Gespräch über einen eigenen App Server anlegen, den ausdrücklich gewählten Titel setzen, die ID sichern, den Server beenden und die interaktive CLI mit genau dieser ID starten. Das ist der aussichtsreichste der untersuchten Wege für eine verlässliche ID vor der ersten Nachricht. Einem leeren Gespräch ohne expliziten Namen fehlt in diesem Versuch die nötige Persistenz. Den echten Moduswechsel zum nativen Chat weiterhin sperren, bis Identität, Speicher, Konto und Freigabe über beide Arten belegt sind.

## Beobachtungen zu 03

| Fall | Gemessen | Konsequenz |
| --- | --- | --- |
| Mehrere Starts | Drei Anfragen nacheinander im selben Ordner bei Server A ergaben drei verschiedene IDs. Der Pfad war sofort gesetzt. B konnte das frische Gespräch ohne Namen weder lesen noch auflisten. | ID aus der konkreten Startantwort sichern. Ein Pfad belegt keine Persistenz. |
| Neustart ohne Turn | Nach dem Beenden von A scheiterten Lesen und Fortsetzen des unveränderten leeren Gesprächs bei einem neuen Prozess mit `-32600`. Ein Gespräch mit `thread/name/set` ließ sich unter derselben ID fortsetzen, ebenso ein benanntes Gespräch mit einem synthetischen Testeintrag. | Separate Fälle. Den Titel niemals als Suchschlüssel verwenden. Ein regulärer Turn wurde nicht ausgeführt. |
| Zwei App Server im selben Testprofil | Beim benannten Testgespräch meldete B für `thread/read` den Zustand `notLoaded`, obwohl A es geladen hatte. B lehnte ein paralleles `thread/resume` mit `-32600` und dem Hinweis auf einen aktiven Schreiber ab. Nur A listete die ID in `thread/loaded/list`. | Die Sicht eines einzelnen Servers beweist keinen freien Zugriff. Der Fehlercode allein ist mehrdeutig. |
| Echte Windows-PTY | Nach dem Beenden des erzeugenden Servers startete die CLI mit `--no-daemon resume <id>` für den nur benannten Thread. Nach 20 Sekunden waren der Prozess aktiv und die Modellanzeige vorhanden. Ein eigener Server verweigerte das gleichzeitige Fortsetzen dieser ID wegen eines aktiven Schreibers. | Starker Hinweis auf die richtige Bindung im Testprofil. Kein Beweis für alle Versionen oder für Zugriff unter verschiedenen Profilen. |
| Gegenprobe beim Hochfahren | Im ersten Versuch mit normalem `resume <id>` stand nach 9 Sekunden noch die Ladeanzeige im Terminal. Ein unabhängiger Server konnte die ID fortsetzen. | Weder verstrichene Zeit noch lebende PTY beweisen Besitz. Zwei gleichzeitige Schreibvorgänge sind damit nicht nachgewiesen. Wartezeit und Startmodus unterschieden sich. |
| Anderes Testprofil | Ein getrenntes CODEX_HOME fand die ID aus A nicht. | Identische Binärdatei genügt nicht für einen gemeinsamen Verlauf. |

Die CLI-Hilfe bestätigt ID-basiertes Resume und Fernverbindung. Für einen gewöhnlichen interaktiven Direktstart ist hier kein maschinenlesbarer Rückkanal zur sicheren Zuordnung belegt. Bei einem gemeinsamen Server müssen Besitzer und Beobachter pro Verbindung unterscheidbar bleiben. Diese Variante ist weiter offen. Die [CLI-Referenz](https://developers.openai.com/codex/cli/reference/) beschreibt `--remote` und `--no-daemon` als getrennte Wege.

## Beobachtungen zu 04

Vier **synthetische** lokale Altverläufe in einem dritten Testprofil. Die Quelle im Test ist vorgegeben. Es wurden keine echten CLI-, Desktop- oder IDE-Daten gelesen.

| Abfrage | Ergebnis |
| --- | --- |
| Standardliste, Seitengröße eins | Drei Einträge auf drei Seiten. CLI im Stamm, IDE im Stamm und CLI im Unterordner. Die Quelle exec erschien erst mit explizitem Filter. |
| Arbeitsordner | Stamm allein lieferte zwei Einträge. Die Liste aus Stamm und Unterordner lieferte alle drei. Exakter Abgleich, kein rekursiver Einschluss. Für große Projekte nicht nur die Stammverzeichnisse abfragen. |
| Archiv | Leere Archivseite bei ausschließlich aktiven Testeinträgen. Positiver Archivfall offen. |
| Lesen | Ein Turn über `thread/turns/list`. `thread/items/list` fehlt in dieser Version (`-32601`). Kein geladenes Gespräch und kein Start-Ereignis nach den Leseabfragen. |
| Herkunft | Für unseren eigenen stdio-Client meldete der Server `vscode`. Das Quellenfeld allein identifiziert die Ursprungsanwendung nicht zuverlässig. |

Das [aktuelle Protokoll](https://developers.openai.com/codex/app-server/) beschreibt beide Seitenabfragen. Die Versionsabweichung verlangt eine eigene Fähigkeitsprüfung. Für unbeaufsichtigte Abfragen zunächst `useStateDbOnly` qualifizieren. Die Standardliste kann Metadaten reparieren. Selbst ohne Gesprächsstart ist der App Server kein garantierter schreibfreier Dateileser. Der Versuch weist keine unveränderte Datenbank nach. Keine regulären Nutzerprofile ohne diese Abklärung testen.

## Wiederholen

[probe.mjs](probe.mjs) nimmt absolute lokale Pfade. Aus der Projektwurzel in PowerShell mit installierter CLI und optional mit kompatiblem node-pty:

```powershell
$bin = "$env:APPDATA/npm/node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe"
$probe = '.scratch/agent-providers/research/codex/probe.mjs'
node $probe $bin
node $probe $bin (Resolve-Path node_modules/node-pty).Path
```

Der zweite Aufruf ergänzt die PTY-Probe. Ein abschließendes `--terminal` führt nur den benannten PTY-Fall aus. Diese Forschungsprobe erzeugt frische temporäre Profile und entfernt sie nach dem Versuch. Eigene Programmumgebung, lokaler Platzhalter für die Modellschnittstelle, kein Zugriff auf Benutzeranmeldung, kein `turn/start`, keine an den Chat gesendete Nachricht. Nur der künstliche Thread bekommt über `thread/inject_items` einen lokalen Testeintrag. Die Ausgabe enthält nur klassifizierte Fehler und Testbefunde. Der Exitcode beschreibt die Durchführung. Abweichende Ergebnisse pro Version einzeln prüfen.

## Offene Nachweise vor Freigabe

- Zwei echte Terminalstarts gleichzeitig mit einem dritten externen Start überlagern. Übergabe mit identischem Zeitplan und gemeinsamem Server wiederholen. Auf Reload, internen Threadwechsel, Abbruch, Prozessbaumende und verlorene Verbindung prüfen. Nur bestätigte Freigabe darf die Reservierung lösen.
- Positive Beispiele aus echten Clients, Worktree, Archiv und isoliertem Konto prüfen. Vorher und nachher den Speicher auf unerwartete Änderungen vergleichen. Die gemeinsame Authentifizierung zwischen CLI und Minimap ist nicht nachgewiesen. Keine Schlüssel oder Tokens übernehmen.
- Den [nativen Abo-Versuch](../../../native-agent-sessions/research/codex-subscription/README.md) getrennt bewerten. Weder neues Login noch Modellaufrufe, bezahlte Turns, macOS, Linux oder gepacktes Minimap waren Teil dieser Probe.
