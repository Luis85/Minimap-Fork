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

- [ ] Speichert jemand während des Lesens, trägt die gelesene Konfiguration ihre eigene Fassung.
  - Prüfung: critical · Test mit einem Speichern genau zwischen den beiden Schritten, rot ohne die Behebung · manual
- [ ] Das gilt auch, wenn ein anderer Prozess das Profil zwischen zwei Blicken ändert.
  - Prüfung: critical · Test mit einem Schreiber nach jedem einzelnen Lesen des Profils, rot ohne die Behebung · manual
- [ ] Der vorhandene Test des Stroms bleibt unverändert und besteht wiederholt.
  - Prüfung: standard · `serve-core.board-settings.test.ts` mehrmals, auch unter Last · manual

## Comments
