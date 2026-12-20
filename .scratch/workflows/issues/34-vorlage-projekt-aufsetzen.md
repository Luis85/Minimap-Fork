# 34: Vorlage „Projekt aufsetzen“

**What to build:** Die Bibliothek bekommt die eingebaute Vorlage „Projekt aufsetzen“ für ein frisch geklontes Projekt: Abhängigkeiten installieren, Umgebung prüfen, erster Build und Test, Konventionen lesen, offene Fragen an den Nutzer.

**Type:** task

**Status:** ready-for-agent

[Plan](../specs/workflows-als-skills.md) · S14 (a) · Einstieg `libraryTemplates` in `src/renderer/src/workflows/library.ts`, Texte im Katalog

## Abnahmekriterien

- [ ] Die Vorlage erscheint neben den vorhandenen Vorlagen in beiden Sprachen und ergibt einen gültigen Entwurf ohne Befunde der Modellprüfung.
  - Prüfung: standard · Entwurf aus der Vorlage besteht die Prüfung · studio
- [ ] Sie enthält eine menschliche Aufgabe für offene Fragen und Abschlussregeln, die ein Agent ohne Minimap prüfen kann (Befehl erfolgreich, Datei vorhanden); sie nennt keine projektbezogenen Befehle, sondern Platzhalter, die der Nutzer füllt.
  - Prüfung: review · Inhalt gegen S14 vergleichen · manual
- [ ] Veröffentlicht und als Skill gespeichert (29) liest sie sich als Anleitung für einen frischen Klon.
  - Prüfung: critical · Mensch liest den erzeugten Skill und folgt ihm in einem neuen Klon mit einem Agenten ohne Minimap · manual

## Comments
