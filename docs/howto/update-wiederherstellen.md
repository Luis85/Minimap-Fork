# Minimap nach einem abgebrochenen Update wieder starten

Warte, bis das Installationsfenster geschlossen ist. Öffne Minimap einmal und prüfe unter **Über Minimap** die Version. Stimmen Version und Arbeitsumgebung, ist keine Neuinstallation nötig. Erscheint **Update nicht installiert**, läuft noch die bisherige Fassung. Der Hinweis erscheint nur einmal. Auch wenn er ausbleibt, kann die Installation unvollständig sein.

## Vor der Neuinstallation

1. Speichere deine Arbeit. Beende Minimap und laufende Agenten, die Programme aus der Installation verwenden. Warte, bis die Prozesse beendet sind.
2. Sichere eine Kopie deines vollständigen Profils an einem privaten Ort. Unter Windows öffnest du dazu im Explorer `%APPDATA%\Minimap`, unter Linux normalerweise `~/.config/Minimap`. Ist `XDG_CONFIG_HOME` gesetzt, liegt der Linux-Ordner unter `$XDG_CONFIG_HOME/Minimap`. Bei einem eigenen Profil sichere den tatsächlich verwendeten Ordner. Lass das Original an seinem Ort. Die Kopie kann persönliche Daten enthalten.
3. Lade das passende Paket der gewünschten Version von der [Release-Seite](https://github.com/MichaelKayos/Minimap/releases) herunter. Wähle dieselbe oder eine neuere Fassung. Prüfe Dateiname, SHA256-Prüfsumme und Herkunft anhand der Hinweise beim Release.

## Windows

Starte `Minimap-Setup-…-x64.exe` mit demselben Windows-Konto wie zuvor. Installiere über die vorhandene Installation, ohne vorher zu deinstallieren. Windows kann beim unsignierten Installer warnen. Bei unklarer Herkunft brich ab. Lösche den Profilordner auch dann nicht, wenn sich Minimap vorher gar nicht öffnen ließ.

## Linux

Speichere `Minimap-…-x86_64.AppImage` in einem Ordner, in den du schreiben darfst. Erlaube in den Dateieigenschaften das Ausführen als Programm. Starte die neue Datei direkt mit demselben Benutzerkonto und gegebenenfalls denselben Profiloptionen. Zeigt ein alter Starter noch auf die bisherige Datei, passe den Pfad nach der Prüfung an.

## Ergebnis prüfen

Öffne **Über Minimap**, vergleiche die Versionsnummer und öffne eine bekannte Arbeitsumgebung. Prüfe deine Einstellungen. Fehlen Daten, beende die App wieder und prüfe zuerst Konto und Profilpfad. Behalte Original und Sicherung getrennt. Überschreibe kein Profil mit einer älteren Kopie, solange die Ursache ungeklärt ist.
