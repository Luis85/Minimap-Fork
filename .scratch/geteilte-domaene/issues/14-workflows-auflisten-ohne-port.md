# 14: Workflows auflisten ohne Port

**What to build:** Das Lesen einer Workflow-Datei samt Prüfung der eingefrorenen Fassung wird eine reine Funktion in `src/shared/workflows/`.

**Type:** task

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 141

**Anforderungen:** A13

[Erhebung](../../architecture/research/einordnung/g-projekt-kit.md), Folgeticket F3.

## Abnahmekriterien

- [ ] Eine reine Funktion nimmt Dateiname, Text und Prüfsumme und gibt das Dokument oder einen Grund (`xml`, `unsupported`, `invalid`, `integrity`); `createWorkflowLibrary` ruft sie.
  - Prüfung: standard · Unit-Test ohne Port · manual
- [ ] Der Test deckt Entwurf, veröffentlichte Fassung und eine veröffentlichte Datei mit falschem Namen.
  - Prüfung: standard · Drei Fälle im Test · manual
- [ ] Ein Bündel nur aus dieser Funktion und `readBpmn` bleibt unter 80 KB minifiziert.
  - Prüfung: review · Messung im Test, Wert im Kommentar des Tickets · manual

## Comments
