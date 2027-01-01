# 15: Offene Codeblöcke schrittweise verarbeiten

**What to build:** Den offenen Block bei neuen Fragmenten fortschreiben. Bei geänderter Quelle oder Sprache den Zustand neu aufbauen.

**Type:** task

**Blocked by:** 13

**Status:** needs-triage

Plan: [Speicher und Reaktionszeit bei langen Sitzungen](../specs/speichernutzung.md)

**Anforderungen:** A3

## Abnahmekriterien

- [ ] Bei doppelter Zeilenzahl wächst die an den Blockparser übergebene Zeichenmenge für einfache offene Codeblöcke höchstens um den Faktor 2,2.
  - Prüfung: standard · Mit drei Backticks und Zeilenumbruch beginnen, dann 100, 200 und 400 Zeilen zu je zehn Zeichen einzeln anhängen und Parser-Eingaben zählen. · manual
- [ ] Die fertige Darstellung entspricht der einmaligen Verarbeitung der ganzen Antwort.
  - Prüfung: standard · Geteilte Zeilenenden, längere Schlussmarken, nachträgliche Linkdefinitionen und Sprachwechsel prüfen. · manual

## Comments
