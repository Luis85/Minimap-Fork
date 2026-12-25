# Leitstand eines großen Vorhabens

Der **Leitstand** (`GLOSSARY.md`) sagt auf einer Seite, wo ein Vorhaben steht, wo es hakt und was zu entscheiden ist. `npm run leitstand` baut ihn aus Laufdateien, als Seite für ein Artefakt oder den Browser und als PDF für einen Bericht. Das Werkzeug braucht Node, Git und den Klon: keine laufende Minimap, kein GitHub, kein Netz. Für das PDF muss Chrome, Edge oder Chromium auf dem Rechner sein (eigener Pfad in `MINIMAP_DIAGRAM_BROWSER`); ohne ihn entsteht nur die Seite.

Der Skill `factory` nutzt es für seine Läufe. Es geht auch ohne ihn.

## Aufbau

| Was | Wo |
| --- | --- |
| Inhalt | `lauf.json`, dazu je Fachbereich höchstens eine Datei auf seinem Branch. Felder: [run-files.md](../../.claude/skills/factory/run-files.md), Schemas: `scripts/leitstand/schema.ts` |
| Beschriftungen | nur `scripts/leitstand/beschriftung.ts` |
| Lesen und Schreiben | `dateien.ts`, `git.ts`, `json.ts` |
| Rechnen | `rechnen.ts` (Stufen, Fortschritt, Warnungen), `zaehlen.ts` (Zahlen aus Tickets) |
| Ändern | `aendern.ts` (eine Tabelle der Felder je Befehl), `antworten.ts` (Klicks des Nutzers) |
| Ausgabe | `seite.ts`, `seite-stil.ts`, `seite-skript.mjs`, `text.ts`, `bauen.ts` (Seite und PDF) |

Ein neues Feld steht im Schema, in der Tabelle seines Befehls und dort, wo es erscheint. `lauf.json` wird streng gelesen: Ein Fehler nennt Datei, Feld und was dort stehen soll. Die Datei eines Fachbereichs verliert nur den kaputten Teil; er steht als Warnung auf der Seite.

## Eigenes Vorhaben ohne Factory

```sh
npm run leitstand -- neu .scratch/kasse/factory/lauf.json --titel "Kasse" --ziel "Bestellungen laufen ohne Netz."
npm run leitstand -- strang kasse --titel "Kasse" --nutzen "Verkaufen geht immer."
npm run leitstand -- meilenstein kasse/1 --titel "Ohne Netz bestellen" --gesamt 12 --gebaut 3
npm run leitstand -- kurz --schlagzeile "Drei von zwölf Tickets sind gebaut." --wo "Bestellen geht ohne Netz." --hakt "Der Drucker fehlt."
npm run leitstand -- bauen ../leitstand
```

Mehr braucht es nicht: Fragen, Kosten, Pakete und Fachbereiche sind freiwillig, und ein Abschnitt ohne Inhalt fehlt auf der Seite. Liegt genau eine `lauf.json` unter `.scratch/*/factory/`, findet das Werkzeug sie; sonst nennt sie `--lauf <datei>`.

## Befehle

`npm run leitstand -- hilfe` nennt alle, `<befehl> --hilfe` die Optionen. Mehrere Änderungen gehen in einem Aufruf, Anführungszeichen bleiben dabei erhalten; Felder heißen wie die Optionen (`aendern --hilfe` nennt alle):

```sh
npm run leitstand -- aendern <<'EOF'
{
  "kurz": { "schlagzeile": "Die Kasse läuft ohne Netz.", "wo": ["12 von 40 Tickets."], "hakt": [] },
  "frage": [{ "id": "dauer", "text": "Wie lange bleiben Bestellungen?", "empfehlung": "30 Tage", "haelt-auf": "zwei Tickets" }],
  "geschafft": ["Bestellen ohne Netz ist fertig."]
}
EOF
```

Ist eine Angabe falsch, bleibt `lauf.json` ganz, wie sie war. Zwei Befehle zugleich kommen nacheinander dran. Nummern von Meilensteinen meinen den Stand vor dem Aufruf; `--zuerst` und `--nach <id>` ordnen um. `zaehlen` rechnet die Zahlen eines Meilensteins, der seine Tickets nennt (`meilenstein kasse/1 --tickets kasse/04,kasse/05`), aus den Branches `stand` und `haupt` (`vorhaben --stand … --haupt …`); vorher `git fetch`.

`strang kasse --metriken '{"ready":3,"criteria":{"done":4,"total":90}}'` setzt die Zahlenfelder eines Strangs, `befund` führt einen Befund, den kein Fachbereich führt, `vorhaben --veraltet-nach 24` ändert, ab wann ein Stand als alt gilt.

## Als Artefakt

`bauen` schreibt `index.html` und `leitstand.pdf` und nennt Adresse und Fähigkeiten. Beide Dateien gehen zusammen mit `publish_files` hinaus; die Adresse kommt einmal mit `vorhaben --seite <adresse>` in die Laufdatei. Der Nutzer antwortet mit Knöpfen, die Antworten liegen in der Datenbank des Artefakts: `db_list` mit `as_file` für `answers`, `steuerung` und `nachrichten`, dann `antworten <dateien>`, zuletzt die ausgegebenen Quittungen mit `db_write`. Von mehreren Fassungen einer Antwort zählt die neueste. Steht in `lauf.json` schon eine andere, bleibt sie, und der Befehl nennt beide.

## PDF im Bericht

`leitstand.pdf` ist dieselbe Seite auf A4, ohne Knöpfe, ohne Anrede und ohne Hinweise an den, der den Leitstand pflegt, mit Ziel, Stand und Seitenzahlen. Es hängt sich an eine Mail oder einen Bericht wie jede Datei; aus dem Artefakt lädt der Nutzer es mit „Als PDF laden“. Die Sätze darin stammen aus `lauf.json`. Schreib sie darum so, dass sie auch jemand versteht, der das Vorhaben nicht kennt.
