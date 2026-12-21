# 06: Strukturierte Diagnose an den Besitzer binden

**What to build:** Den Messzugang der ersten Spur für weitere Kernmodule öffnen. Bestehende Logger und Anfragekennungen mit einer begrenzten, ausschließlich lokalen Sicht verbinden.

**Type:** task

**Plan:** [Diagnostik, Entscheidungen 1–7](../specs/diagnostik.md) · [Schichten](../../../docs/howto/architektur-einstieg.md)

**Blocked by:** 05

**Status:** needs-triage

## Abnahmekriterien

- [ ] Je Quelle gibt es einen zugewiesenen Zugang mit erlaubten Operationen. Unbekannte Felder und freie Nutzdaten werden vor Übergabe an den Monitor abgewiesen.
  - Prüfung: review · Eine Testquelle kann weder fremde Kennungen setzen noch Prompts, Pfade oder Fehlertexte einschleusen. · manual
- [ ] Ein Trace trägt Vorgänger, Start, Ende und Ausgang. Synchrone und asynchrone Fehler sowie Abbrüche beenden den betroffenen Schritt genau einmal.
  - Prüfung: critical · Zwei gleichzeitige Anfragen haben getrennte Spuren. Ein späterer Hintergrundtakt übernimmt keine alte Anfragekennung. · manual
- [ ] Speicher und Zahl aktiver Quellen sind begrenzt. Überlauf und fehlende Messungen werden explizit ausgewiesen.
  - Prüfung: review · Unter Last wird die älteste Probe verworfen, ohne den Fachaufruf zu blockieren oder denselben Fehler rekursiv zu protokollieren. · manual

## Comments

21.12.2026 · Folgeauftrag. Kein Netzwerkexport und kein Zugriff auf echte Nutzerdaten für die Prüfung.
