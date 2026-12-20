---
stage: build
---

# 34: Vorlage „Projekt aufsetzen“

**What to build:** Die Bibliothek bekommt die eingebaute Vorlage „Projekt aufsetzen“ für ein frisch geklontes Projekt: Abhängigkeiten installieren, Umgebung prüfen, erster Build und Test, Konventionen lesen, offene Fragen an den Nutzer.

**Type:** task

**Status:** ready-for-agent

Plan: [workflows-als-skills](../specs/workflows-als-skills.md) · S14 (a) · Einstieg `libraryTemplates` in `src/renderer/src/workflows/library.ts`, Texte im Katalog

## Abnahmekriterien

- [ ] Die Vorlage erscheint neben den vorhandenen Vorlagen in beiden Sprachen und ergibt einen gültigen Entwurf ohne Befunde der Modellprüfung.
  - Prüfung: standard · Entwurf aus der Vorlage besteht die Prüfung · studio
- [ ] Sie enthält eine menschliche Aufgabe für offene Fragen und Abschlussregeln, die ein Agent ohne Minimap prüfen kann (Befehl erfolgreich, Datei vorhanden); sie nennt keine projektbezogenen Befehle, sondern Platzhalter, die der Nutzer füllt.
  - Prüfung: review · Inhalt gegen S14 vergleichen · manual

## Comments

20.12.2026 · Gebaut in Welle 1 (`62a59cfbd`, `c50d29c94`), Prüfung am Ende. Abschlussregel „Datei vorhanden“ nicht verwendet: `artifact` passt im Modell nur zu einer Dienstaufgabe, die eine Datei schreibt.

20.12.2026 · Entscheidung S23 im Plan: Dienstaufgaben mit `<Platzhalter>`-Befehlen und Abschluss „Befehlsresultat“.

20.12.2026 · Manuelle Prüfung nach workflows/29 und 32 (Person, nicht Abnahmekriterium): die Vorlage veröffentlichen, als Skill speichern und ihm in einem frischen Klon mit einem Agenten ohne Minimap folgen.

20.12.2026 · Übergabe an den Autopilot.
