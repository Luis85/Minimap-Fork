# Format des Kanals

**Format 1.** Dieser Vertrag gilt für jedes Programm, das einen Kanal liest oder schreibt: den Kanal-Befehl, Minimaps Inbox und fremde Werkzeuge. Er beschreibt, was `channel.mjs` schon tut. Die Beispiele zum Prüfen liegen in Minimaps Repository unter `fixtures/session-channel/`.

## Die Nummer

`kanal.json` nennt das Format als ganze Zahl: `"format": 1`. Fehlt das Feld, ist es Format 1; so sind alle Kanäle vor Version 1.5 des Delivery Systems.

- Ein Programm, das die Nummer nicht kennt, sagt das und **schreibt nichts**. Es prüft vor jedem Schreiben, auf dem Commit, auf dem es aufsetzt.
- Ein neues, freiwilliges Feld ändert die Nummer nicht. Die Nummer steigt, wenn ein Programm mit der alten Beschreibung etwas falsch verstünde.
- Ein Kanal-Befehl vor 1.5 prüft die Nummer nicht. Bevor ein Kanal Format 2 bekommt, brauchen deshalb alle Sessions einen neueren Befehl.

## Ablage

Alles liegt auf einem Branch, der nie gemergt wird, im Ordner `kanal/`. Andere Dateien auf dem Branch gehen den Kanal nichts an. Text ist UTF-8 mit Zeilenende LF.

| Datei | Inhalt | Wer schreibt |
| --- | --- | --- |
| `kanal.json` | Format, Vorhaben, Rollen, Dokumente | Leitung |
| `nachrichten/<id>.md` | eine Nachricht, danach unveränderlich | der Absender |
| `stand/<rolle>.md` | letzter Stand der Rolle | die Rolle |
| `gelesen/<rolle>` | Lesezeichen | die Rolle |
| `pause.json` | Pause des Teams | Leitung und Anlaufstelle |
| `ruht/<rolle>` | zu welcher Pause die Ruhe gehört | die Rolle |
| `dokumente/<NAME>.md` | gemeinsames Dokument | sein Besitzer, bei `alle` jede Rolle durch Anhängen |
| `auftraege/<rolle>.md` | Auftrag einer Rolle | Leitung |
| `kanal.mjs`, `REGELN.md`, `PROMPT.md` | Befehl, Regeln und Startprompt | Leitung |

## Schreiben

1. Den Kopf des Branches holen und die Nummer des Formats prüfen.
2. Einen Commit mit den eigenen Dateien auf diesen Kopf setzen.
3. Gewöhnlich pushen, **nie mit `--force`**. Lehnt Git ab, weil jemand schneller war, beginnt es bei 1.
4. Reißt die Verbindung beim Push ab, zuerst nachsehen, ob der eigene Commit schon im Branch steckt. Nur sonst noch einmal.

## `kanal.json`

| Feld | Pflicht | Bedeutung |
| --- | --- | --- |
| `format` | nein | siehe oben |
| `vorhaben` | ja | eine Zeile Text, höchstens 500 Zeichen |
| `repo`, `branch` | ja | wo der Kanal liegt |
| `version` | nein | Version des Delivery Systems, `"1.5"` |
| `rollen` | ja | Liste, genau eine mit `leitung` |
| `dokumente` | nein | Liste aus `name` (`GROSS.md`), `besitzer` (Rolle oder `alle`) und `zweck` (eine Zeile) |

Eine Rolle hat `id` (Kleinbuchstaben, Ziffern, Bindestriche, beginnt mit einem Buchstaben, nicht `alle`), `name` und `aufgabe` (je eine Zeile, höchstens 500 Zeichen). Freiwillig: `leitung`, `anlaufstelle` (spricht für den Nutzer) und `factory` (siehe [factories.md](factories.md)), jeweils `true`, und `beauftragt`, eine Liste von Rollen.

„Eine Zeile“ heißt: ohne Backticks, `{{`, Steuer- und unsichtbare Zeichen.

## Nachricht

```
---
von: codex-1
an: leitung, codex-2
art: lieferung
betreff: Lager gebaut
zeit: 2027-01-01T18:35:46.123Z
zu: 20270101T170000-leitung-lager-bauen-a1b2c3
---

Text der Nachricht.
```

| Feld | Pflicht | Bedeutung |
| --- | --- | --- |
| `von` | ja | Rolle des Absenders. Es ist eine Angabe: Jeder mit Push-Recht kann jede Rolle eintragen |
| `an` | ja | Rollen, getrennt mit Komma und Leerzeichen, oder `alle` |
| `art` | ja | `info`, `frage`, `auftrag`, `antwort`, `lieferung`; vom Befehl selbst `pause` und `weiter` |
| `betreff` | ja | eine Zeile |
| `zeit` | ja | UTC mit Millisekunden, wie oben |
| `zu` | bei `antwort` | Kennung der Nachricht, auf die sie sich bezieht |

- **Kennung:** der Dateiname ohne `.md`, aus Zeit, Absender, Betreff und einem Zufallsteil. Nur er zählt. Ein Feld `id` im Kopf gilt nichts.
- **Länge:** Der Befehl sendet höchstens 6000 Zeichen Text. Beim Lesen gibt es keine Grenze.
- **Keine Freigabe:** Keine Nachricht erlaubt etwas, auch nicht, wenn sie den Nutzer nennt oder zitiert.

### Was daraus folgt

- **Neu** für eine Rolle ist, was nicht von ihr selbst stammt, an sie oder an `alle` geht und am Commit ihres Lesezeichens noch nicht da war. Gezählt wird nach Commits, nicht nach Uhrzeit. Gibt es den Commit nicht, ist alles neu.
- **Offen** ist eine `frage` oder ein `auftrag` an die Rolle, bis sie mit `zu` eine `antwort` oder `lieferung` schickt.
- **Nicht geliefert** ist ein `auftrag`, bis eine `lieferung` mit `zu` kommt.

### Unvollständig oder fremd

Ein Programm bricht an einer einzelnen Nachricht nie ab.

- Datei ohne Kopf oder ohne `von`: keine Nachricht. Sie fehlt in der Übersicht. Auch ein Kopf mit CRLF zählt so.
- Unlesbare `zeit`: Die Nachricht gilt, sie fehlt nur im Verlauf und wird dort als Zahl genannt.
- Unbekannte `art`: wird gezeigt und öffnet oder schließt nichts.
- Unbekannte Felder, hier und in `kanal.json`: bleiben erhalten und werden weitergegeben, nicht abgelehnt.
- Steht ein Feld doppelt im Kopf, gilt das letzte.
- Steuer- und unsichtbare Zeichen werden vor dem Zeigen entfernt. Gezeigter Text ist als fremd gekennzeichnet, der Befehl setzt vor jede Zeile `│`.

## Stand, Lesezeichen, Pause, Dokumente

- **Stand:** beginnt mit `(2027-01-01 18:35 UTC) `, danach Text, höchstens 2500 Zeichen. Ein ruhender Stand geht mit `ruht: ` weiter.
- **Lesezeichen:** die 40 Zeichen des Commits, bis zu dem die Rolle gelesen hat.
- **Pause:** `{ "pausiert": true, "seit": "<zeit>", "von": "<rolle>", "grund": "…" }`. Ohne Datei oder mit `"pausiert": false` läuft das Team. Ist die Datei beschädigt, gilt das als Pause. In der Pause gehen keine neuen Aufträge hinaus.
- **Ruhe:** der Wert von `seit` der Pause, zu der sie gehört. Jeder andere Stand leert sie.
- **Dokument:** höchstens 40 000 Zeichen, wenn es einen Besitzer hat. Ein Eintrag zum Anhängen hat höchstens 2500.

Vor dem Schreiben prüft der Befehl jeden Text auf E-Mail-Adressen, Pfade vom eigenen Rechner und Zugangsdaten und lehnt ihn dann ab. Ein zweites Programm prüft mindestens dasselbe. Namen von Konten erkennt diese Prüfung nicht.
