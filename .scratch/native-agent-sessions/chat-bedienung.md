# Arbeiten im Agenten-Chat

Der Chat teilt sich den Workspace mit Terminal, Dateien und Vorschau. Die Blase rechts kennzeichnet die eigene Nachricht. Darunter stehen die tatsächlich mitgesendeten Bezüge. Die Anzeige eines Dateinamens ist kein eingefrorener Stand der Datei. Ein Klick auf eine Projektdatei öffnet ihre aktuelle Fassung in der Vorschau. Verweise außerhalb der Umgebung bleiben Text.

## Start und Auftrag

Im Dialog **Neue Session** erst **Agenten-Session**, dann **Codex** oder **Claude Code** wählen. Claude Code verwendet die Anmeldung der installierten CLI. Die Anmeldung und der Kontowechsel bleiben bei Claude Code. Anschließend in Minimap **Erneut prüfen** wählen. Für die Textvorschau stehen die Modellnamen Sonnet und Opus zur Auswahl. Ob das Konto sie tatsächlich verwenden darf, entscheidet der Anbieter. In dieser Vorschau gibt es keine Bildübergabe, Skills, Werkzeuge oder Schreibrechte für Claude. Die normale Terminal-Session bleibt unabhängig davon verfügbar.

Die Modellauswahl im Startdialog gilt auch beim Einstieg ohne erste Nachricht. Im Chat zeigt **Kontext** die wirksamen Einstellungen und die Auswahl für den nächsten Auftrag. Enter sendet, Umschalt+Enter beginnt eine neue Zeile. Vom fokussierten Verlauf aus führt die nächste Tabulatortaste zum Sprung in die Eingabe.

- **Design** – Ein Bild per Zwischenablage, aus dem Dateimanager oder über **+** hinzufügen. Die Miniatur öffnet die Vorschau. PNG, JPEG und WebP brauchen ein Modell, das Bildeingaben meldet. Insgesamt sind 4 MiB Bilddaten möglich.
- **Dokumente und Tabellen** – Über **+** externe Textdateien, CSV, DOCX oder XLSX auswählen. Minimap liest bei DOCX den Dokumenttext und bei XLSX die gespeicherten Werte sichtbarer Blätter mit Zelladressen. Auch ausgeblendete Zeilen und Spalten eines sichtbaren Blatts können enthalten sein. Formeln werden nicht ausgeführt oder mitgeschickt. Ohne gespeicherten Wert entfällt die Formelzelle. Zahlen und Datumswerte erscheinen als Rohwerte. Bei Office-Dateien gelten je 4 MiB für die Datei und für die entpackten, verwendeten XML-Teile. Vor dem Senden den extrahierten Inhalt durch Klick auf den Dateinamen prüfen.
- **Code** – Mit @ Dateien im Arbeitsordner auswählen und am Anfang einer Nachricht mit / einen Skill hinzufügen. Die Dateiprüfung kann einen Zeilenbezug in den Entwurf übernehmen. Ein beendeter Auftrag kann fehlgeschlagene Prüfungen enthalten. Der produktive Codex-Pfad bleibt im Leseprofil.

Bis zu acht externe Anhänge sind möglich. Text aus Anhängen und eingelesenen Projektdateien teilt sich 64 KiB. Bei gleichem Dateinamen erst entscheiden, welche Fassung bleiben soll. Erst das Senden übergibt die Inhalte an den Anbieter. Der lokale Chatverlauf speichert die Anhangsnamen. Die Antwort kann Inhalte wiedergeben.

## Weiterarbeiten und Aufräumen

Mit **Strg+F** oder **Cmd+F** im fokussierten Chat suchen. Enter und Umschalt+Enter wechseln den Treffer. Escape schließt die Suche. Beim Bearbeiten oder Wiederholen landet die frühere Anweisung im Entwurf. Bezüge vor dem Senden erneut prüfen. Ein bestehender Entwurf wird nur auf Wunsch ergänzt.

Angeheftete Bezüge lassen sich in derselben Session erneut auswählen. Erst das Hinzufügen zur aktuellen Nachricht nimmt sie in den Versand auf. Pins und Entwürfe bleiben im Fenster beim Wechsel der Session erhalten. Beim Neuladen gehen sie verloren.

Während eines Laufs lässt sich ein Folgeauftrag im Leseprofil ausdrücklich einreihen. Die Warteschlange bleibt im aktuellen Fenster. Eine Rückfrage, eine Freigabe, ein fehlgeschlagener Schritt oder ein unklarer Abschluss pausiert sie. Nur ein unmittelbar beobachteter erfolgreicher Abschluss erlaubt den nächsten Start. Der Hauptprozess prüft dafür Lauf-ID und Ereignisfolge. Nach Schließen und Wiederöffnen des Feldes pausierte Aufträge vor dem manuellen Senden prüfen. Ein Neuladen des Fensters verwirft die lokale Warteschlange.

Eine Antwort lässt sich als neue Markdown-Datei im Projektstamm speichern und öffnen. Bei einem bestehenden Namen einen anderen wählen. Das Speichern ist eine ausdrückliche Aktion in Minimap und gibt dem Agenten keine Schreibrechte.

**Unterbrechen** stoppt den aktuellen Auftrag. Das Schließen eines Feldes entfernt die Ansicht. Zum Beenden einer freien Agenten-Session die Aktion in der Sessionübersicht verwenden. Unter **Beendet** kann nach dem Schließen aller Gesprächsfelder der lokale Minimap-Verlauf gelöscht werden. Dateien im Projekt, der CLI-Verlauf von Claude Code und Daten beim Anbieter bleiben erhalten. Die Codex-Abmeldung im Startdialog gilt für alle Fenster und ist während eines laufenden Codex-Auftrags gesperrt.
