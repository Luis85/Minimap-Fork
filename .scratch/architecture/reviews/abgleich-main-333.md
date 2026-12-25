# Abgleich mit `main`: Autopiloten (#333) und Ollama-Gedanken (#378)

Geprüft und gegengeprüft am 25. Dezember 2026 auf `6e0c2ec4f`. Merges `f9f1d49c7` und `a3f19d531`, dazu die Handauflösungen bis `870328d8b`. **Vollständig und richtig, kein P0, kein P1.**

- **Code:** Zeilenvergleich über Basis, `main`, Umbau und Merge: nichts verloren, auch nicht still. Alle vier `autopilots.*` gehen durch das Tor; ein Agent kann sich darüber keinen Autopiloten einschalten. Kein neuer Schreibweg an der Reservierung vorbei.
- **Tests:** kein Fall und keine `expect`-Zeile verloren; vier Dateien heißen seit `main` anders, der Zusatz des Umbaus ist wortgleich umgezogen. Geändert ist nur die Fassung `1.2` zu `1.3` und die vereinigten Listen.
- **Regeln:** nichts gelockert. Zwei Einträge in `core-glieder-erlaubt.ts` kommen unverändert aus `main`.
- **Bewusste Abweichungen** (Fassung 1.3; `trigger` nur in `src/main/workflows/library.ts`): in Ordnung für Nutzer und Kit.

Nicht geprüft: E2E, `quality:static`, Build, die Regeltests mit ESLint. #351 fehlt noch und wird eigens geprüft.

| Nr. (alle P2) | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| ABGLEICH-1 | `src/shared/agent-api/operations/propose-an-autopilot.ts:96` | `autopilots.list` steht auf „Ansicht“. **Entschieden mit E259: „Sehen“.** Noch nicht gebaut | Stufe heben, mit Test, `docs/workflows.md` und `docs/breaking-changes.md`; vor der Veröffentlichung |
| ABGLEICH-2 | `tests/lint/core-glieder-erlaubt.ts`, `e-host-dienste.md`, erweiterungen/81 | `machine` und `settings` der Erweiterung für Pull Requests haben kein Ziel, obwohl #333 jetzt da ist (E209) | Ziel eintragen, Zählung nachführen |
| ABGLEICH-3 | `docs/architecture.md:188` | nennt 58 Dateien in Gegenrichtung, gezählt sind 77 | neu zählen, Zählweise dazuschreiben |
| ABGLEICH-4 | `pull-requests.claims`, `pull-requests.set-fastlane`, `workflow-runs.stack`; git/14, 19, 20 | Drei neue Einträge im Fenstervertrag nennt weder ein Ticket noch der Baubericht. E258 (Fastlane nur der Mensch) spricht vom Feature; für das Label am Pull Request gilt nach E124 noch „mit `control` frei“ | nachtragen, und die Art `fastlane` am Pull Request ausdrücklich sperren oder den Nutzer fragen |
| ABGLEICH-5 | `.scratch/agenten-zugriff/specs/agenten-api.md` | Die Tabelle der Operationen nennt `autopilots.*`, aber kein `ecs.*` | ein Verweis auf `docs/howto/ecs-cli-mcp.md` |

## Nachprüfung ABGLEICH-1, 25. Dezember 2026

`79a04c6f1` (`pr-369/workflows-78`, ein Commit auf dem Entwurf des Abgleichs mit #351), von mir am Diff gelesen: **weg.** `autopilots.list` verlangt „Sehen“, `autopilots.events` bleibt bei „Ansicht“, wie E259 sagt. Neuer Test für fremde und eigene Agenten samt Anfrage; Doku, Spec und `breaking-changes.md` nachgeführt. Die geänderte `expect`-Zeile (`view` zu `see`) ist die Entscheidung selbst. 134 Tests dazu grün. Merge erst nach dem geprüften Abgleich mit #351. Nicht geprüft: die Journey `vorschlag-einschalten`, `quality:change`.
