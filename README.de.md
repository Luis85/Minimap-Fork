# Minimap

Deutsch · [English](README.md)

Öffne einen Projektordner und arbeite in einem Fenster mit Dateien, Agenten und Tickets. Im Session-Raster siehst du, welche Session deine Aufmerksamkeit braucht. Im Explorer kannst du Texte lesen und bearbeiten. Das Workflow-Board zeigt die Markdown-Tickets des Projekts und schreibt Änderungen in die Dateien zurück.

## Schnellstart für 0.1.0

### 1. Paket auswählen und prüfen

Öffne die [Releases von Minimap](https://github.com/MichaelKayos/Minimap/releases). Lade für Version 0.1.0 das passende Paket und `SHA256SUMS.txt` in denselben Ordner. Die Pakete sind unsigniert. Prüfe vor dem Start die Herkunft und die Prüfsumme. Brich bei einer Abweichung ab.

| System | Paket | Prüfen und starten |
| --- | --- | --- |
| Windows x64 | `Minimap-Setup-…-x64.exe` | Führe im Download-Ordner in PowerShell `Get-FileHash .\Minimap-Setup-*-x64.exe -Algorithm SHA256` aus. Vergleiche den Wert für deine Datei mit der passenden Zeile in `SHA256SUMS.txt`. Starte den Installer für dein Benutzerkonto. Öffne Minimap danach im Startmenü. |
| Linux x64 | `Minimap-…-x86_64.AppImage` | Führe im Download-Ordner `sha256sum --check --ignore-missing SHA256SUMS.txt` aus. Neben deiner Datei muss `OK` stehen. Mache die Datei mit `chmod +x DATEINAME` ausführbar und starte sie mit `./DATEINAME`. Ersetze DATEINAME durch den vollständigen Dateinamen. |
| macOS | Kein Paket für 0.1.0 | Für diese Version gibt es keinen macOS-Download. |

**Windows kann vor einem unbekannten Herausgeber warnen.** SmartScreen kann die Herkunft des unsignierten Installers nicht anhand einer Signatur bestätigen. Starte ihn nur, wenn du der Quelle vertraust. Mit der [GitHub CLI](https://cli.github.com/) kannst du zusätzlich die Herkunft des Pakets prüfen. Ersetze DATEINAME durch den Namen deines Downloads und führe `gh attestation verify DATEINAME --repo MichaelKayos/Minimap` aus.

### 2. Claude Code verbinden

Installiere für den Sessionstart [Git](https://git-scm.com/downloads) ab 2.45. Installiere [Claude Code](https://code.claude.com/docs/en/setup) separat. Öffne in Minimap **Einstellungen → Anbieter → Konten**. Falls du noch nicht angemeldet bist, wähle beim Claude-Konto **Anmelden …**. Falls mehrere Anmeldewege zur Wahl stehen, wähle **Abo** oder **Console (API)**. Schließe die Anmeldung im eingebauten Terminal ab.

### 3. Die erste Session starten

1. Wähle **Datei → Ordner öffnen …** und öffne einen Projektordner, dem du vertraust.
2. Wähle **Datei → Neue Session mit Optionen …**. Wähle **Claude Code** als Anbieter und **Chat** als Session-Art.
3. Schreibe unter **Erste Nachricht** zum Beispiel „Erkläre mir den Aufbau dieses Projekts, ohne Dateien zu ändern.“ Klicke auf **Starten**.

Wenn der Start scheitert, prüfe unter **Einstellungen → Anbieter → Verbindungen und Diagnose**, ob Minimap Claude Code findet. Einen gewöhnlichen Ordner kannst du auch ohne Git öffnen.

## Wo deine Daten bleiben

- Projektdateien und Tickets liegen im Projektordner. Das Board liest standardmäßig `.scratch/<Bereich>/issues/`. Wer den Ordner teilt oder Änderungen pusht, kann auch diese Dateien weitergeben.
- Minimap übergibt deine Nachricht und den eingebundenen Kontext an Claude Code. Dazu können Dateiinhalte und Bilder gehören. Claude Code kann diese Daten zur Verarbeitung an den eingerichteten Anbieter senden. Prüfe den Kontext, bevor du vertrauliche Daten einbeziehst.
- Unter **Hilfe → Feedback geben …** speichert Minimap Entwürfe im lokalen Profil. Zum Veröffentlichen brauchst du die GitHub CLI (`gh`) mit einem angemeldeten Konto. Prüfe in der **Vorschau** Text, Konto und Ziel. Entferne private Angaben und Zugangsdaten. Erst **Öffentliches Issue erstellen** veröffentlicht die Rückmeldung in [MichaelKayos/Minimap](https://github.com/MichaelKayos/Minimap/issues). Alle können sie lesen. Das Löschen des lokalen Entwurfs entfernt das Issue auf GitHub nicht.

## Handy koppeln

1. Verbinde Rechner und Handy mit demselben vertrauenswürdigen WLAN. Öffne das Handy-Symbol in der Titelleiste und wähle **Remote Control aktivieren**.
2. Scanne den QR-Code mit dem Handy. Bei einem lokalen Zertifikat vergleiche den SHA-256-Fingerabdruck im Browser mit dem auf dem Rechner. Brich ab, wenn du ihn nicht prüfen kannst oder er abweicht. Wähle **Hier verbinden**, falls angeboten.
3. Das Handy kann laufende Sessions des Rechners und Pull Requests offener Projekte lesen und Nachrichten an Sessions offener Projekte senden. Das Starten von Sessions sowie Freigaben und Terminaleingaben erlaubst du getrennt.

**Remote Control beenden** stoppt den Zugriff. Über **Gekoppelte Geräte → Entfernen** löst du die Kopplung eines Geräts.

## Updates und Grenzen

Die Release-Pakete suchen standardmäßig auf GitHub nach Updates. Unter **Hilfe** kannst du **Automatisch nach Updates suchen** ausschalten oder **Nach Updates suchen …** wählen. Minimap lädt verfügbare Updates im Hintergrund herunter, wenn die Installation das erlaubt.

- **Windows** verschiebt die Installation, solange noch Programme aus dem Installationsordner laufen. Sichere deine Arbeit und beende diese Programme vor dem nächsten Beenden von Minimap.
- **Linux** zeigt bei fehlenden Schreibrechten im AppImage-Ordner nur einen Hinweis. Lade dann die neue Datei von GitHub und prüfe sie wie oben beschrieben.
- Lokale Entwicklungsbuilds haben keine integrierten Updates. Bei einer unterbrochenen Installation hilft die [Anleitung zur Wiederherstellung](docs/howto/update-wiederherstellen.md).

## Im Projekt arbeiten

- **Git** öffnest du mit Strg+Umschalt+G. Beim Verwerfen bisher unverfolgter Dateien kann Minimap sie in einen Wiederherstellungsordner im Git-Verzeichnis verschieben. Merke dir den angezeigten Pfad. Kopiere die Dateien bei Bedarf zurück, ohne vorhandene Dateien zu überschreiben.
- **Kosten** zeigt Schätzungen anhand der Tokenpreise und getrennt davon die Beträge, die Claude Code meldet. Bei einem Abo können diese Werte von deiner Rechnung abweichen. Über **Preise konfigurieren** kannst du eigene Preise hinterlegen.

![Session-Raster mit Explorer](docs/screenshots/session-raster.png)

<details>
<summary>Weitere Ansichten aus dem Beispielprojekt</summary>

![Startseite](docs/screenshots/startseite.png)
![Leseansicht](docs/screenshots/leseansicht.png)
![Neue Session](docs/screenshots/neue-session.png)
![Übersicht der Features](docs/screenshots/workflow-features.png)
![Board mit geöffnetem Ticket](docs/screenshots/workflow-ticket.png)

</details>

## Aus dem Quellcode starten

Installiere Node.js 24 oder 26. Führe im Projektordner `npm ci` und dann `npm run dev` aus. Mit `npm run check` prüfst du den Entwicklungsstand. Die [Testdokumentation](docs/electron-testing.md) beschreibt die lokalen Tests und die Abläufe in GitHub Actions.

[Produkt](PRODUCT.md) · [Bedienung und Tastenkürzel](docs/user-flows.md) · [Glossar](GLOSSARY.md) · [Entscheidungen](docs/adr/)

## Lizenz

Für Minimap gilt die [MIT-Lizenz](LICENSE). Abhängigkeiten haben eigene Lizenzen. Für das Claude Agent SDK gelten [Anthropics Bedingungen](https://code.claude.com/docs/en/legal-and-compliance). Minimap ist ein unabhängiges Projekt. Claude und Claude Code sind Bezeichnungen von Anthropic.
