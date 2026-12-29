# Feedback geben

Melde ein Problem oder schlage eine Idee für Minimap vor. Öffne im App-Menü **Hilfe** › **Feedback geben …** oder wähle denselben Befehl in der Suche (Strg+K, auf dem Mac ⌘K). Das geht auch auf der Startseite ohne geöffneten Ordner.

## Neue Rückmeldung

1. Wähle unter **Art** zwischen **Problem** und **Idee**. Gib einen kurzen **Titel** ein und beschreibe, was passiert ist oder was dir helfen würde. Bei einem Problem kannst du **Schritte zum Nachstellen** ergänzen.
2. Minimap speichert deine Eingaben automatisch im lokalen Profil. Sobald **Im Profil gespeichert** erscheint, kannst du das Formular schließen und den Entwurf später wieder aus der Liste öffnen. Die Liste zeigt Titel, Datum und Stand. Mit **Neue Rückmeldung** beginnst du einen weiteren Entwurf.

## Vorschau

1. Fülle **Titel** und **Beschreibung** aus und wähle **Vorschau**. Minimap prüft dafür das GitHub-Konto der GitHub CLI (`gh`).
2. Lies den genauen Titel und Text und prüfe das angezeigte **GitHub-Konto**. Das Issue erscheint öffentlich im Repository `MichaelKayos/Minimap`. Lass persönliche Angaben, lokale Pfade und Zugangsdaten weg. Die einzigen automatisch hinzugefügten Angaben sind Version und Betriebssystem. Mit **Weiter bearbeiten** kannst du den Text ändern oder die Häkchen bei **Version hinzufügen** und **Betriebssystem hinzufügen** entfernen.
3. Wähle erst nach der Prüfung **Öffentliches Issue erstellen**. Bei Erfolg zeigt Minimap die Issue-Nummer und einen Link. Nach dem Speichern findest du den Link im Eintrag **Veröffentlicht**. Kann Minimap den Link noch nicht sichern, wähle **Link im Profil sichern**. Das Issue ist schon öffentlich. Minimap sendet es dabei kein zweites Mal.

Direkt vor dem Senden vergleicht Minimap den Anmeldenamen und die Konto-ID bei `gh` mit dem Konto aus der Vorschau. Bei einer Abweichung stoppt der Versand. Falls das Konto außerhalb von Minimap in der kurzen Zeit danach wechselt, kann das Issue unter einem anderen Namen erscheinen. Bestätigt GitHub das Issue, zeigt Minimap dann beide Namen und den Link.

## Unklar

Wenn GitHub den Versand nicht bestätigt, öffne den Eintrag **Unklar** und wähle **Issue auf GitHub suchen**. Findet Minimap ein eindeutiges Issue, zeigt es den Link. Gibt die Suche den Entwurf wieder frei, prüfe zuerst auf GitHub, ob das Issue inzwischen erschienen ist. Minimap sendet nie automatisch erneut. Ein neuer Versand erfordert wieder **Vorschau** und **Öffentliches Issue erstellen**.

## Text kopieren

Mit **Text kopieren** kannst du Titel und Text sichern, auch wenn der Versand gerade nicht möglich ist. Falls die Zwischenablage nicht verfügbar ist, kopiere den markierten Text aus dem angezeigten Feld.

Fehlt die GitHub CLI, installiere sie an einem der im Hinweis genannten Orte. Fehlt die Anmeldung, führe `gh auth login` im Terminal aus und öffne die Vorschau erneut. Prüfe bei fehlender Verbindung dein Netz und warte bei erreichter Anfragegrenze vor einem weiteren Versuch.
