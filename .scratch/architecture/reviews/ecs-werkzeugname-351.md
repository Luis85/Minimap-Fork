# ECS nach #351: REL-49, REL-52 und die Anleitung

Geprüft: `4b52f551c96877ad478abd84abaf49866c3ec1a0` (`pr-369/befunde-ecs-351`), am Diff gelesen, 25. Dezember 2026. 862 Tests der Bereiche und 622 der Regeltests, die Dokumente lesen, sind grün. **REL-49 und REL-52 sind sachlich weg, die Anleitung zu `path` und `rule` stimmt. Hält trotzdem, wegen einer fehlenden Entscheidung (ECS-N7).**

- **ECS-N7 (P1).** Der Commit benennt das Werkzeug `ecs_edit` am Server `studio` in `ecs_draft` um. So heißt es schon in `main`, und zwei bestehende `expect`-Listen aus `main` ändern sich dafür (`tests/unit/main/studio/tool-gateway.test.ts:156`, `tests/unit/shared/studio/studio-tool.test.ts:153`). Das ist Abweichung 11 des Bauauftrags. Weder Plan noch Ticket tragen es, der Name war nur ein Vorschlag im Befund REL-52 der Release-Sitzung. **Frage an den Nutzer, Empfehlung: ja, umbenennen.** Unter gleichem Namen speichert das eine Werkzeug, das andere nicht. Folge: Eine selbst angelegte Erlaubnis `mcp__studio__ecs_edit` greift nicht mehr, Claude fragt neu; `docs/breaking-changes.md` sagt es. Der neue Test verhindert, dass sich so ein Paar wieder einschleicht; mit dem alten Namen ist er rot.

Eingestuft, wie von Improvement erbeten:
- **ECS-N8 (P2).** Die Hülle ohne `detail` steht noch an vier Stellen (`docs/breaking-changes.md`, `docs/architecture.md`, ADR 0024, Kommentar in `tests/support/agent-api-faces.ts`). Beim nächsten Dokumentenbündel mitnehmen.
- **KIT-18 (P2, steckt auch in `main`).** `scripts/lib/pr-record.mjs:366` liest den Kopf fremder Akten direkt mit `parse` aus `yaml`; nach Angabe von Improvement brauchen 803 Zeichen mit 400 Ebenen über 7 Sekunden, von mir nicht nachgemessen. Es trifft Skripte und Skills, nicht die App. Vorschlag: denselben begrenzten Leser wie im Projekt-Kit nehmen, nach KIT-13.

## Entscheidung und Urteil, 25. Dezember 2026

Der Nutzer hat ECS-N7 im Leitstand mit Ja beantwortet (`werkzeug-ecs-draft`, 15:07 UTC, im Original gelesen). **`4b52f551c96877ad478abd84abaf49866c3ec1a0` darf gemergt werden**, REL-49, REL-52 und ECS-N7 sind weg.

Berichtigung zu ECS-N7: Es ist noch eine dritte Datei aus `main` betroffen, `tests/unit/shared/studio/ecs-operations.test.ts`. Dort ändert sich eine `expect`-Zeile, aber nur im Aufruf (`ecs.edit` wird `ecs.draft`); das erwartete Ergebnis `conflict` bleibt. Das folgt aus der angenommenen Umbenennung und schwächt nichts ab. Die Frage an den Nutzer nannte nur die zwei Dateien mit geändertem Ergebnis. Die Entscheidung gehört noch in `zielarchitektur.md`.
