---
stage: verify
---

# 167: Regel: Fünf Bestandslisten für Architekturregeln, die niemand prüft

**What to build:** Ein Regeltest nennt je Regel die Stellen, die heute dagegen verstoßen oder als Einzige dürfen. Eine neue Stelle lässt ihn scheitern, eine überholte Zeile auch; die Listen werden nur kürzer.

**Type:** task

**Blocked by:** keine

**Status:** ready-for-agent

Plan: [Zielarchitektur](../specs/zielarchitektur.md) · Anlass: [Konformitätsprüfung vom 30. Dezember 2026](../../../docs/review/architektur-soll-ist-2026-12-30.md), Befunde 4 bis 7

**Anforderungen:** A2, A9

Die Regeln stehen in `docs/architecture.md`, geprüft hat sie bisher niemand. Der Import vom Vertrag in die Domäne ist in fünf Tagen von 83 auf 128 Dateien gewachsen, ohne dass es auffiel. Muster: `tests/lint/core-glieder-erlaubt.ts`.

## Abnahmekriterien

- [x] Domäne importiert Vertrag: Die Dateien unter `src/shared/` ohne `contract/`, die heute aus `contract/` importieren, stehen in der Liste (128 auf `3067d0e078`). Das Auflösen bleibt bei geteilte-domaene/04 und 06.
  - Prüfung: standard · Regeltest mit gutem und schlechtem Fall · manual
- [x] Routen lesen keine Uhr für eine Entscheidung: `Date.now()` in einem Vergleich oder als Ablauf steht unter `src/main/ipc/routes/` nur in den gelisteten Dateien; ein Zeitstempel in einer Meldung zählt nicht.
  - Prüfung: standard · Regeltest mit gutem und schlechtem Fall · manual
- [x] Wer lauscht: Jeder Aufruf von `listen` auf einem Server in `src/main` steht mit Adresse und Grund in der Liste.
  - Prüfung: critical · Regeltest mit gutem und schlechtem Fall · manual
- [x] Wer Prozesse startet: `node:child_process`, `node:worker_threads` und `utilityProcess` stehen nur in `src/main/adapters/`.
  - Prüfung: standard · Regeltest mit gutem und schlechtem Fall · manual
- [x] Dateinamen des Profils stehen nur in Adaptern, in `src/main/ports/app-data.ts` und in den gelisteten Dateien. Dass jeder Bestand dort beschrieben ist, prüft schon der Typ (remote-control/381).
  - Prüfung: standard · Regeltest mit gutem und schlechtem Fall · manual
- [x] `docs/architecture.md` nennt den Test bei jeder der fünf Regeln statt „niemand“.
  - Prüfung: standard · Zeilen im Diff · manual

## Comments

- 2026-12-29: Angelegt vom Solution Architect nach der Konformitätsprüfung. 2026-12-30 vom Nutzer freigegeben. Beim Bau zu wählen: eine Regeldatei oder, wo es genügt, ein Regelpaket von fallow (`banned-import`, `banned-call`).
- 2026-12-30: Gebaut als eine Regeldatei statt als Regelpaket von fallow, weil Uhr, Adresse und Namen im Profil mehr brauchen als einen verbotenen Import. Gezählt: 128 Dateien der Domäne, 2 Routen mit Uhr (vertrag-und-ipc/04 baut sie ab), 6 Server und 7 andere Stellen mit `listen`, kein Prozessstart außerhalb der Adapter, 24 Dateien mit Namen im Profil. Was nicht auffällt, steht im Kopf von `tests/lint/bestand.ts`.
