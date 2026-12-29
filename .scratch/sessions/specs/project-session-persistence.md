# Project Session Persistence

Eine Entwicklerin veröffentlicht zu ihrem Pull Request die zugehörige Session. Ein Kollege kann im Knowledge-Graphen vom PR zur Session navigieren, obwohl auf seinem Rechner weder der Anbieter noch der Chat vorhanden ist. Der Knoten belegt die Zuordnung. Was im Gespräch entschieden wurde, steht weiterhin nur dort, wo es ausdrücklich dokumentiert wurde.

Der Entwurf erweitert [Sessions](../spec.md) auf Basis von [#385](https://github.com/MichaelKayos/Minimap/pull/385). [Inbox #388](https://github.com/MichaelKayos/Minimap/pull/388) ist das Vorbild für die Verteilung. Beide Branches funktionieren unabhängig voneinander.

## A1 · Eine Session freigeben

Alle Sessions bleiben zunächst lokal. Vor der einzelnen Freigabe zeigt Minimap Repository, Remote, Zielbranch `sessions` und die vollständigen zu veröffentlichenden Felder. Wer das Repository lesen kann, sieht auch diese Daten und ihre Git-Historie. Abbrechen schreibt nichts. Neue Sessions und Abzweigungen erben keine Freigabe. Ohne Git bleibt die lokale Arbeit möglich.

## A2 · Ausschließlich Metadaten

Vorschlag für eine Datei `sessions/<id>.json` auf `refs/heads/sessions` mit einer zufällig erzeugten öffentlichen UUID und einer optionalen, ausdrücklich gewählten PR-Nummer im selben Repository.

~~~json
{
  "schemaVersion": 1,
  "id": "68275dba-6d3c-42d7-ae44-f97cb5c14e00",
  "pullRequest": 385
}
~~~

Minimap baut den Datensatz aus genau diesen Feldern neu auf. Die Zuordnung zur lokalen Anbieter-ID bleibt auf dem Rechner. Keine Prompts, Antworten, Zusammenfassungen, abgeleiteten Titel, Werkzeugausgaben, Anhänge, Pfade oder Zugangsdaten in Dateien, Dateinamen oder Commit-Texten. Vor der Freigabe auch auf die üblichen Git-Angaben zu Autor und Zeitpunkt hinweisen.

## A3 · Getrennter Git-Abgleich

Den Branch beim ersten Mal mit eigener Historie anlegen. Nur geprüfte Datensätze aufnehmen. Arbeitsbranch, Index, Worktree und `messages` bleiben unberührt. Bei fremder Historie anhalten. Nach konkurrierendem Push erneut lesen und unabhängige Einträge zusammenführen. Gleiche ID mit abweichenden Daten als Konflikt anzeigen. Kein Force-Push. Bei fehlendem Schreibrecht bleibt Lesen möglich. Den Stand als Wort anzeigen, etwa „Lokal“, „Ausstehend“, „Veröffentlicht“ oder „Konflikt“.

## A4 · Ein Knoten je Session

Bei aktivem Abgleich den Branch auf Änderungen prüfen. Nur reguläre Dateien mit passender ID, bekannter Version und erlaubten Feldern einlesen. Ungültige Datensätze melden und aus dem Graphen ausschließen. Repository, Knotentyp `session` und öffentliche ID bilden den stabilen Schlüssel. Wiederholter Abruf, Neustart und eine lokal bekannte Zuordnung erzeugen keinen zweiten Knoten.

Die optionale PR-Nummer liefert eine Kante von der Session zum Pull Request. Fehlt der PR lokal, bleibt die Referenz erhalten. Ohne Zuordnung bleibt der Knoten einzeln adressierbar. Ein importierter Knoten ist als „Aus Git“ erkennbar. Er gibt keinen Zugriff auf den Chat, startet keinen Prozess und erlaubt weder Anhängen noch Fortsetzen. Die Darstellung des gesamten Graphen liegt außerhalb dieses Entwurfs.

## Abnahme

- **A1–A2** In Arbeitskopie A zwei Sessions mit eindeutigen Testtexten in Chat und Titel anlegen. Eine Freigabe abbrechen, die andere mit PR-Bezug bestätigen. Alle Commits auf `sessions` auf Pfade, Felder und Testtexte prüfen. Nur der bestätigte Datensatz ist enthalten.
- **A3** Mit zwei Arbeitskopien und einem Bare-Remote gleichzeitig veröffentlichen. Nach Verbindungsabbruch erneut versuchen. Beide Einträge bleiben genau einmal erhalten. Vorgemerkte und ungespeicherte Änderungen bleiben unverändert.
- **A4** In Arbeitskopie B ohne lokale Session zweimal abrufen und neu starten. Genau ein Session-Knoten verweist auf den gewählten PR. Ohne PR bleibt ein Knoten ohne Kante. Zusatzfeld mit Chattext, falsche ID und unbekannte Version verwerfen. Ein widersprüchlicher Datensatz ersetzt keinen vorhandenen Knoten.

## Gates

Profilvorschlag **komplex** wegen des öffentlichen Datenvertrags. Vor Umsetzung klären, welche Verknüpfungen die erste Version braucht und wie eine Freigabe später korrigiert oder zurückgezogen wird. Frühere Git-Commits bleiben dabei lesbar.
