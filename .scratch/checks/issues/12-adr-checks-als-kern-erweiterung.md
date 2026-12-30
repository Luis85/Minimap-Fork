---
stage: verify
---

# 12: ADR: Checks als Kern-Erweiterung

**What to build:** Ein ADR legt fest, wie Checks als Kern-Erweiterung gebaut sind und wie sie ihre Workflows an die Runtime geben.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Status:** ready-for-agent

## Hinweise

- Grundlage: Abschnitt „Einordnung in die Zielarchitektur“ der [Spec](../spec.md). Die Entscheidungen V1, V2 und V5 des Nutzers gehören hinein; fehlt eine, steht sie im ADR als offen.
- Geprüfter Einstieg: `src/main/ipc/plugins/define.ts` (Operationen einer Erweiterung), `contributions.ts` (`autopilotTemplates` als Vorbild), `src/main/workflows/library.ts`.

## Abnahmekriterien

- [x] Das ADR nennt den allgemeinen Beitrag für Definitionen, seine Kennungen und Fassungen und was beim Abschalten der Erweiterung mit laufenden Läufen geschieht.
  - Prüfung: review · ADR · manual
  - Beleg: ADR · docs/adr/0068-checks-als-kern-erweiterung.md
- [x] Es zeigt, wie die Freigabe am Inhalt von YAML-Datei und Skripten hängt, ohne einen zweiten Freigabeweg.
  - Prüfung: review · ADR · manual
  - Beleg: ADR · docs/adr/0068-checks-als-kern-erweiterung.md
- [x] Es führt je Leitsatz L2 bis L5 und je Anforderung A1, A2, A3, A10 und A23 auf, wie sie erfüllt ist. Eine Abweichung geht vor dem Bau an den Nutzer.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer
  - Beleg: Nutzer · Zustimmung am 29.12.2026, keine Abweichung
- [x] Ein kleiner Versuch belegt, dass die Runtime einen Workflow aus einem Beitrag findet, startet und als Aufruf in einem anderen ausführt.
  - Prüfung: standard · Versuch mit Test · manual
  - Beleg: test · tests/unit/main/workflows/monitor/contributed-definitions.test.ts

## Comments

- 2026-12-29 · Aus der Vorgabe des Nutzers geschnitten, dass Agenten Workflows und Checks vollständig bedienen und beide in die Zielarchitektur passen.
- 2026-12-29 · ADR 0068 geschrieben, der Versuch gelingt. Er nennt zwei allgemeine Erweiterungen der Runtime, die 04 baut: ein benanntes Ergebnis und den erwarteten Inhalt eines Skripts. Offen ist die Zustimmung des Nutzers.
- 2026-12-29 · Der Nutzer hat ADR 0068 angenommen.
