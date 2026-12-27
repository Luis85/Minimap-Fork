---
stage: verify
---

# 95: Wer der Konfiguration des Boards folgt, bekommt eine neue Konfiguration manchmal mit der alten Fassung

**What to build:** Fassung und Konfiguration, die Minimap zusammen nennt, stammen immer aus demselben Lesen.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Speichert jemand die Konfiguration, die nur im Profil liegt, meldet `board.watch-config` als nächste Änderung manchmal schon die neuen Epics, aber die `revision` von davor. Kurz danach kommt eine zweite Änderung mit der richtigen Fassung. Wer mit der ersten schreibt, bekommt einen Konflikt, den es nicht gibt. Auch `board.config` und das Fenster lesen auf demselben Weg.

Gefunden als unregelmäßig roter Test (`serve-core.board-settings.test.ts`), einmal in der CI auf `845011e317` und einmal bei agenten-zugriff/53.

Ursache: `revisedConfig` (`src/main/workflow/follow.ts`) las zuerst den Eintrag im Profil und bildete daraus die Fassung, wartete dann auf die Datei im Projekt und las den Eintrag danach noch einmal für die Konfiguration. Ein Speichern dazwischen passte zur Konfiguration, nicht zur Fassung.

## Was passieren sollte

Beide kommen aus einem einzigen Lesen des Profils, nachdem feststeht, dass die Datei im Projekt nicht gilt.

## Abnahmekriterien

- [x] Speichert jemand während des Lesens, trägt die gelesene Konfiguration ihre eigene Fassung.
  - Prüfung: critical · Test mit einem Speichern genau zwischen den beiden Schritten, rot ohne die Behebung · manual
  - Beleg: test · tests/unit/main/workflow/revised-config.test.ts: „speichert jemand, während die Datei im Projekt gelesen wird“, rot ohne die Behebung · 3e6d17a89
- [x] Das gilt auch, wenn ein anderer Prozess das Profil zwischen zwei Blicken ändert.
  - Prüfung: critical · Test mit einem Schreiber nach jedem einzelnen Lesen des Profils, rot ohne die Behebung · manual
  - Beleg: test · tests/unit/main/workflow/revised-config.test.ts: „speichert ein anderer Prozess zwischen zwei Blicken ins Profil“, rot ohne die Behebung · 3e6d17a89
- [x] Der vorhandene Test des Stroms bleibt unverändert und besteht wiederholt.
  - Prüfung: standard · `serve-core.board-settings.test.ts` mehrmals, auch mit verzögertem Lesen · manual
  - Beleg: test · tests/unit/main/app/serve-core.board-settings.test.ts: unverändert, sechsmal grün; mit einer zufälligen Verzögerung vor dem Lesen der Datei zwölfmal grün, ohne die Behebung mit einer Verzögerung an derselben Stelle einmal in acht Läufen rot wie in der CI · 3e6d17a89

## Comments

- 2026-12-27: Gebaut in 3e6d17a89. Der Port `BoardConfig.read` nennt zur Konfiguration den Eintrag, aus dem sie entstand; `revisedConfig` bildet die Fassung daraus. Unter Linux geprüft, nicht unter Windows und macOS; nicht unabhängig gegengelesen.
- 2026-12-27 (zwei Punkte der Leitung, gebaut):
  - **Fassung beim Schreiben:** Die Konfiguration im Profil prüft ihre Fassung jetzt in demselben `update`, das schreibt (`BoardConfig.save` mit `holds`). Speicherte ein anderer Prozess zwischen Prüfen und Schreiben, bleibt sein Stand, und das Ergebnis ist `changed`. Vorher überschrieb Minimap ihn.
  - **„Im Repository speichern“** liest den Eintrag im Profil nur einmal: Konfiguration und unbekannte Schlüssel stammen aus demselben Stand. Lässt sich das Profil nicht lesen, entsteht wie bisher keine Datei (`unsaved`). `exportEntry` am Port entfällt, niemand braucht es mehr.
  - Test: `tests/unit/main/workflow/save-config.test.ts`, mit einem fremden Schreiber genau vor dem Schreiben und genau nach dem Lesen.
  - **Grenze:** Entsteht `.minimap/workflow.json` erst zwischen Prüfen und Schreiben, landet das Gespeicherte noch im Profil; Projekt und Profil sind zwei Dateien und lassen sich nicht in einem Zug prüfen.
