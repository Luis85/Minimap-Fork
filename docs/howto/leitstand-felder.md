# Laufdateien des Leitstands

Der Inhalt des [Leitstands](leitstand.md) liegt in kleinen JSON-Dateien: eine Datei, ein Schreiber. Pflicht ist nur `lauf.json` mit `title`; alles andere ist freiwillig. Maßgeblich ist das Schema in `scripts/leitstand/schema.ts`; `npm run leitstand -- pruefen` nennt kaputte Felder und Widersprüche.

Die Dateien nennen Sitzungen und Kosten. Sie gehören auf einen eigenen Branch und nie in einen Pull Request: Die Geschichte behält sie. Keine Geheimnisse, keine Protokolle.

## `lauf.json`

`npm run leitstand -- neu <datei>` legt sie an, die übrigen Befehle ändern sie.

```json
{
  "title": "Kasse umbauen",
  "goal": "Bestellen ohne Netz.",
  "summary": {
    "updated": "2026-01-05T10:30:00Z",
    "headline": "Es fehlt nur der Bondruck.",
    "where": ["Bestellen geht ohne Netz."],
    "stuck": ["Der Drucker hängt. In Arbeit."]
  },
  "pace": "weiter",
  "strands": [
    {
      "id": "kasse",
      "title": "Kasse (#12)",
      "benefit": "Immer verkaufen.",
      "stand": "origin/pr-12/stand",
      "metrics": { "next": "drei danach" },
      "milestones": [
        { "title": "1 · Bestellen", "tickets": ["kasse/04", "kasse/05"] },
        { "title": "2 · Drucken", "tickets": ["kasse/06"], "stand": "origin/pr-12/stand-m2" }
      ]
    }
  ],
  "recent": ["Bestellen ist fertig."],
  "stand": "origin/pr-12/stand",
  "main": "origin/main",
  "staleHours": 2,
  "maxUnreviewed": 4,
  "quotaLimit": 85,
  "departments": [
    { "id": "bau", "title": "Bau", "branch": "origin/pr-12/leitstand-bau", "file": ".scratch/kasse/factory/bau.json" }
  ],
  "packages": [{ "id": "offline", "title": "Bestellen ohne Netz", "benefit": "Die Kasse nimmt an." }],
  "questions": []
}
```

- `summary`, `recent`: einfache Sätze; `stuck` sagt auch, was dagegen geschieht.
- `strands` nennt **jeden** Meilenstein, auch die nicht begonnenen, mit seinen `tickets` und dem Branch, auf dem sie gebaut werden (`stand`; sonst der des Strangs, dann der des Vorhabens). `zaehlen` rechnet Zahlen und `builtAt`; `next` schreibst du.
- `main`: `main` des Ziel-Repositorys, in einem Fork das des Hauptprojekts.
- `processLimits` ändert Schwellen des Blocks „Prozess“; er entsteht aus den Commits der Laufdateien, also nach jeder Änderung committen.
- `quota` schreibt nur `kontingent`, `pace` nur `antworten` oder `vorhaben --tempo`.
- `quotaLimit` (Prozent der Woche, sonst 85) und `costLimit` (US-Dollar) sind die vereinbarten Grenzen.
- `inMainFindings`: `hält auf` (Vorgabe) oder `Hinweis`, siehe `inMain` unten.
- `departments`: Nennen zwei Dateien dasselbe Feld, gilt die spätere in dieser Reihenfolge.

## Datei eines Fachbereichs

Nur nötig, wenn mehrere Sitzungen selbst melden. Jede hat ihre Datei auf ihrem Branch, wie unter `departments` genannt. Fehlt `branch`, stehen dieselben Felder direkt am Eintrag in `lauf.json`.

```json
{
  "updated": "2026-01-05T10:30:00Z",
  "state": "arbeitet",
  "doing": "baut das Bestellen ohne Netz",
  "session": "https://claude.ai/code/session_…",
  "packages": [
    { "id": "offline", "started": true, "tickets": [{ "id": "kasse/04", "merges": [] }] }
  ],
  "findings": [],
  "questions": [],
  "handover": ["Als Nächstes: kasse/05."]
}
```

- `state`: `arbeitet`, `wartet`, `angehalten`, `fertig`. `doing`: ein einfacher Satz.
- `handover`: höchstens zehn Zeilen für die nächste Sitzung; erscheint nie auf der Seite.
- `progress` (`{ "M1": { "built": 17, "proven": 2 } }`): nur für Stränge, deren Meilensteine keine `tickets` nennen.

## Pakete

Teile desselben Pakets aus mehreren Dateien gehören über `id` zusammen. Commits sind volle Hashes.

| Feld | Inhalt |
| --- | --- |
| `title`, `benefit`, `tickets` | was es ist und bringt; je Ticket die `merges` in Reihenfolge |
| `started` | begonnen |
| `commit` | der letzte Merge, sobald alles gemergt ist, Behebungen eingeschlossen |
| `review` | `{ verdict, commit }` mit `frei` oder `hält` |
| `cutReview` | dasselbe für den Teil, der schon in einem Schnitt steckt; ein `hält` hält das Paket auf |
| `release` | `{ commit, product, ux, architecture }`, je `frei` oder `nicht frei` |
| `delivered` | der Commit, der im Pull Request angekommen ist |

`review`, `release` und `delivered` wiederholen den `commit` des Pakets, nicht die Spitze des Stand-Branches. Daraus folgen die Stufen: `geplant` → `im Bau` → `gebaut` (gemergt) → `geprüft` (`frei` für diesen Commit, kein offener P0 oder P1) → `freigegeben` (drei Freigaben) → `übertragen`. Eine spätere Behebung macht ein altes Urteil von selbst ungültig.

`cut` ist der Stand zur Freigabe: `{ milestone, commit, state }`, `commit` erst, wenn er feststeht.

## Befunde

`{ id, package, severity, title, owner, rule, state, commit, inMain }`. `severity` ist `P0` bis `P3`, `owner` die `id` eines Fachbereichs, `rule` kurz die verletzte Regel, `state` `offen`, `in Arbeit`, `geliefert` oder `erledigt`. Ein Befund hat ein Paket und eine Kennung; trifft er mehrere, bekommt jedes seinen eigenen. Wer ihn schließt, nennt in `commit` die Behebung. `inMain` nennt das Ticket eines Fehlers, der schon in `main` steckt; mit `inMainFindings: "Hinweis"` hält er das Paket nicht auf. Eine Datei, die den Befund nur bearbeitet, lässt `title` und `severity` weg.

## Fragen

`{ id, short, text, recommendation, why, blocks, answer }`: nur, was der Nutzer entscheiden muss, in den Worten, die er lesen soll. Rechte, Mergen und Mehrausgaben gehören in den Chat. `blocks` nennt, was wartet. Eine geänderte Frage bekommt eine neue `id`. Formuliert `lauf.json` die Frage eines Fachbereichs um, steht dessen Wortlaut in `asks` (`frage --wortlaut`).

Klicks des Nutzers (`answers/<id>`, `steuerung/tempo`, `nachrichten/<zeit>`) liegen in der Datenbank der Seite. `antworten` trägt ein, was zur Frage passt, und ersetzt nie eine andere Antwort.
