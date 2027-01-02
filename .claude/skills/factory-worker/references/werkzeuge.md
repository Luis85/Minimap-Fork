# Werkzeuge eines Factory Workers

Was andere Worker Stunden gekostet hat, steht unter „Fallen“. Ausführliche Rezepte: `docs/howto/README.md`, alle Befehle: `docs/howto/entwicklungsbefehle.md`.

## Welche Frage, welches Werkzeug

| Ich will … | Werkzeug |
| --- | --- |
| wissen, ob ich hier bauen kann und was zu lesen ist | `npm run werkbank -- <bereich/nn> …` |
| Code finden, bevor ich Dateien öffne | `npm run code-doku:suche -- <symbol\|datei\|ordner>` |
| wissen, was wohin gehört | `docs/coding-guidelines.md` und `docs/howto/architektur-einstieg.md`, in `docs/architecture.md` nur der Abschnitt zur Schicht, dann das Rezept in `docs/howto/` |
| ein Wort richtig verwenden | `GLOSSARY.md` |
| einen Test auf der richtigen Ebene schreiben | Skill `testing`; Fakes für Ports unter `tests/fakes/` |
| eine Oberfläche entwerfen, bevor ich sie baue | Skill `ui-clickdummy` |
| sehen, wie es in der App aussieht | Skill `live-check` (`npm run live -- …`, eigenes Profil) |
| schnell wissen, ob es noch passt | `npm run check:fast`; committet: `npm run check:fast -- <basis>` |
| nur die Tests zu meiner Änderung | `npx vitest run --changed <basis>` |
| Abläufe in der App prüfen | `npm run build:e2e`, dann `node tests/e2e/run.mjs --affected` |
| sicher sein vor dem Push | `npm run check:push`; am Ende eines Pakets mit `-- --voll` |
| keinen neuen Befund hinterlassen | `npm run quality:change -- --base <basis>` |
| alle Regeltests | `npx vitest run --project lint` |
| einen roten CI-Lauf verstehen | `npm run ci:fehler -- <pr\|lauf>` |
| nebeneinander schreiben lassen | `npm run worktree:add`, je Schreiber ein Worktree |
| Aufräumen am Ende | Skill `simplify` auf den eigenen Commits, `npm run worktree:tidy` |

## Fallen

- **Regeltests:** `check:push` führt nur einen Teil aus. Vor jeder Lieferung einmal alle, sonst bleiben sie über Lieferungen hinweg rot.
- **Einstiege und Zusammenbau:** Wer einen Einstieg oder einen Port ändert, lässt auch `tests/unit/main/app/` laufen; diese Tests bauen den Zusammenbau nach und stehen in keiner geänderten Datei.
- **Rot nur im Parallellauf:** den Fall allein wiederholen und beide Ergebnisse nennen, mit Commit, System und erster Fehlermeldung.
- **Rot auch ohne die Änderung:** auf der Basis nachprüfen, dann nennen statt beheben.
- **SIGKILL oder Zeitgrenze:** Speicher, nicht Code. Schwere Läufe nacheinander, `MINIMAP_KLEINER_RECHNER=1`.
- **Probe „Entfernen“** prüft den letzten Commit: erst committen, dann starten.
- **Erzeugte Dateien** (`packages/extension-api/types`, Projekt-Kit, Diagramme) nach einem Merge neu erzeugen, nie von Hand zusammenführen.
- **`docs/architecture.md`:** Neues als eigener Punkt, keine lange Zeile verlängern; dort entstehen die meisten Konflikte.
- **Andere Systeme:** „Fertig“ heißt nicht „unter Linux grün“. Pfade, Prozesse, Dateiverweise und Zeilenenden unter Windows und macOS mitdenken und Ungeprüftes nennen.
- **Neustart mitprüfen:** Was gespeichert wird, einmal schreiben, beenden, neu laden. Fehler dort fand bisher kein Unit-Test von selbst.
