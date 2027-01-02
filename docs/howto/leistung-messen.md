# Leistung am Handy messen

Eine Messung, keine Prüfung (`remote-control/363`): Sie startet die gebaute App mit einem festen, großen Testprojekt, geht die wichtigsten Wege am Handy durch und schreibt auf, wie lange sie dauern und womit der Hauptprozess beschäftigt war. Damit lässt sich ein Stand vor und nach einer Änderung vergleichen.

## Messen

```sh
npm run build:e2e
node tests/e2e/run.mjs --stage=leistung
```

Der Lauf nutzt ein eigenes Profil, den nachgestellten Agenten und keine Verbindung zu GitHub oder einem Anbieter. Er braucht rund 4 GB freien Speicher. Reicht der nicht, läuft er in der CI, dreimal nacheinander auf demselben Läufer:

```sh
gh workflow run electron-e2e.yml --ref <branch> -f systeme=leistung
```

Die Ergebnisse stehen in der Zusammenfassung des Laufs und als Artefakt `leistung`.

| Variable | Wirkung |
| --- | --- |
| `MINIMAP_LEISTUNG_OUT` | Pfad der Ergebnisse ohne Endung; sonst bei den Protokollen des Laufs |
| `MINIMAP_LEISTUNG_ROUNDS` | wie oft jeder Weg je Abschnitt gemessen wird, sonst 10 |

## Lesen

`leistung.md` und `leistung.json` nennen je Weg Anzahl, Median, 90-%-Wert und längsten Lauf, einmal in Ruhe, einmal, während mehrere Chats arbeiten, und einmal, während zwölf Worktrees dazukommen. `board.worktree` in der Rangliste zählt, wie oft das Board eines Worktrees neu gelesen wurde. Dazu kommen die Rangliste des Hauptprozesses, seine Stillstände, die Größe des Testprojekts, Commit, Betriebssystem, Kerne und Speicher.

- **Nur Läufe vom selben Rechner vergleichen.** In der CI nennt das Ergebnis den Läufer.
- **Erst die Streuung ansehen.** Ein Unterschied zählt, wenn er größer ist als der zwischen drei Läufen auf demselben Stand.
- **Zeiten machen den Lauf nicht rot.** Er scheitert nur, wenn ein Weg nicht ankommt oder die Messung fehlt.

## Grenze

Das Handy ist ein Electron-Fenster in Handygröße. Über Safari, ein echtes iPhone oder das Mobilfunknetz sagt die Messung nichts. Dort bleibt nur der Versuch am Gerät.
