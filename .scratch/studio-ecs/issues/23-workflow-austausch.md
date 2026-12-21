# 23: Workflow-Austausch und Skill-Ausgabe

**What to build:** Bibliothek, BPMN-Austausch, Workflow-Paket und Skill-Ausgabe aus PR #276 zeigen Herkunft und Bindungen im ECS.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 17, 20

**Status:** needs-triage

## Abnahmekriterien

- [ ] Import prüft fehlende Typen und weist auf drohenden Verlust hin. Ein Paket überträgt weder Laufjournal noch lokale Berechtigungen.
  - Prüfung: critical · Das importierte Paket enthält keine privaten Rechte · manual
- [ ] Nur veröffentlichte Workflows liefern Skills. Vergleich und Klick sind vor dem Schreiben erforderlich. Fremde Dateien bleiben unverändert.
  - Prüfung: critical · Der fremde Ordner bleibt bytegleich · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Rundlauf mit gebundenem Teilprozess, verändertem Skill-Ordner und verweigerter Ausgabe · manual

## Comments
