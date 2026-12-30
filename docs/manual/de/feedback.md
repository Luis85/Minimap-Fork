# Feedback geben

Melde ein Problem oder schlage eine Idee für Minimap vor. Öffne im App-Menü **Hilfe** › **Feedback geben …** oder wähle denselben Befehl in der Suche (Strg+K, auf dem Mac ⌘K). Das geht auch auf der Startseite ohne geöffneten Ordner.

## Neue Rückmeldung

1. Wähle unter **Art** zwischen **Problem** und **Idee**. Gib einen kurzen **Titel** ein und beschreibe, was passiert ist oder was dir helfen würde. Bei einem Problem kannst du **Schritte zum Nachstellen** ergänzen.
2. Minimap speichert deine Eingaben automatisch im lokalen Profil. Sobald **Im Profil gespeichert** erscheint, kannst du das Formular schließen und den Entwurf später wieder aus der Liste öffnen. Die Liste zeigt Titel, Datum und Stand. Mit **Neue Rückmeldung** beginnst du einen weiteren Entwurf.

Zum Speichern darf der Titel bis zu 256 Zeichen haben, die Beschreibung und die Schritte zum Nachstellen jeweils bis zu 65.536 Zeichen. Ein Emoji kann als mehrere Zeichen zählen. Ist eine Eingabe zu lang, kürze sie oder kopiere sie vor dem Schließen.

## Vorschau

Für Vorschau und Versand brauchst du die ausgelieferte Minimap-App. Für den gesamten Issue-Text gilt die Grenze von 65.536 Zeichen einschließlich Überschriften, Schritten und ausgewählten Zusätzen.

1. Fülle **Titel** und **Beschreibung** aus und wähle **Vorschau**. Minimap prüft dafür das GitHub-Konto der GitHub CLI (`gh`).
2. Prüfe Titel, Text und das angezeigte **GitHub-Konto**. Die Vorschau macht unsichtbare Zeichen kenntlich, etwa einen Tabulator als `⟦U+0009⟧`. Ein eingegebenes `⟦` erscheint dabei als `⟦⟦`. Beim Kopieren und Versenden bleiben die ursprünglichen Zeichen erhalten. Das Issue erscheint öffentlich im Repository `MichaelKayos/Minimap`. Lass persönliche Angaben, lokale Pfade und Zugangsdaten weg. Die einzigen automatisch hinzugefügten Angaben sind Version und Betriebssystem. Mit **Weiter bearbeiten** kannst du den Text ändern oder die Häkchen bei **Version hinzufügen** und **Betriebssystem hinzufügen** entfernen.
3. Wähle erst nach der Prüfung **Öffentliches Issue erstellen**. Bei Erfolg zeigt Minimap die Issue-Nummer und einen Link. Nach dem Speichern findest du den Link im Eintrag **Veröffentlicht**. Kann Minimap den Link noch nicht sichern, wähle **Link im Profil sichern**. Das Issue ist schon öffentlich. Minimap sendet es dabei kein zweites Mal.

Während der Übertragung steht beim Eintrag **Sendet …**. Wenn du das Formular wieder öffnest oder dieselbe Rückmeldung in einem anderen Minimap-Fenster auswählst, siehst du dort den laufenden Versand. Lass Minimap und das sendende Fenster geöffnet, damit die Bestätigung ankommt. Die Suche nach dem Issue erscheint erst, wenn der Versand ohne eindeutige Antwort endet.

Direkt vor dem Senden vergleicht Minimap den Anmeldenamen und die Konto-ID bei `gh` mit dem Konto aus der Vorschau. Bei einer Abweichung stoppt der Versand. Falls das Konto außerhalb von Minimap in der kurzen Zeit danach wechselt, kann das Issue unter einem anderen Namen erscheinen. Bestätigt GitHub einen anderen Anmeldenamen, zeigt Minimap beide Namen und den Link. Bei gleichem Namen und abweichender Konto-ID weist Minimap auf den Kontowechsel hin.

## Unklar

1. Wenn GitHub den Versand nicht bestätigt, öffne den Eintrag **Unklar** und wähle **Issue auf GitHub suchen**. Verwende das GitHub-Konto aus der Vorschau. Minimap zeigt mögliche Issues ab fünf Minuten vor dem Versuch mit Nummer, Link und Erstellungszeit. **Wortgleicher Text** ist ein Hinweis. Auch eine leere Liste lässt offen, ob das Issue angelegt wurde.
2. Prüfe die Links. Wähle **Das ist meine Meldung** bei einem eigenen Issue, das zu dieser Rückmeldung gehört und noch keiner anderen zugeordnet ist. Bereits zugeordnete Issues und wortgleiche Issues anderer Konten werden mit Link als Hinweise angezeigt.
3. Wähle **Keine davon ist meine**, wenn du den Entwurf wieder bearbeiten willst und kein Treffer zu deiner Rückmeldung gehört. Die Schaltfläche erscheint, wenn bei Abschluss der Suche laut GitHub mehr als zehn Minuten seit dem Versandversuch vergangen sind. Ein erneuter Versand kann eine doppelte Meldung erzeugen, auch nach einer leeren Suche.

Minimap sucht nach jeder Auswahl erneut. Prüfe die Treffer erneut, wenn sich die Auswahl geändert hat. Nur deine bestätigte Wahl ordnet ein Issue zu oder gibt den Entwurf frei. Für einen erneuten Versand brauchst du eine neue **Vorschau** und musst dort erneut **Öffentliches Issue erstellen** wählen.

## Rückmeldungen sichern und neu beginnen

Ist die Datei mit den Rückmeldungen beschädigt, stelle sie aus einer Sicherung wieder her. Stammt sie aus einer neueren Version, aktualisiere Minimap.

Nur bei einer beschädigten oder mit einer neueren Version gespeicherten Datei bietet Minimap **Sicherung vorbereiten** an. Wähle diese Option, wenn du mit einer leeren Liste beginnen willst, und prüfe den angezeigten Speicherort. Erst mit **Sichern und neu beginnen** sichert Minimap die Datei dort und leert die Liste. Fordert Minimap dich auf, die Datei selbst zu verschieben, nutze den angezeigten Pfad und lade die Rückmeldungen danach erneut.

## Text kopieren

Mit **Text kopieren** kannst du Titel und Text sichern, auch wenn der Versand gerade nicht möglich ist. Falls die Zwischenablage nicht verfügbar ist, kopiere den markierten Text aus dem angezeigten Feld.

Fehlt die GitHub CLI, installiere sie an einem der im Hinweis genannten Orte. Fehlt die Anmeldung, führe `gh auth login --hostname github.com` im Terminal aus. Öffne danach die **Vorschau** erneut. Bei einem Eintrag mit dem Stand **Unklar** wähle stattdessen **Issue auf GitHub suchen**. Prüfe bei fehlender Verbindung dein Netz und warte bei erreichter Anfragegrenze vor einem weiteren Versuch.
