# 94: Modulgrenzen durch Architekturtests absichern

**What to build:** Die Regeln für Imports, Plugin-Kontext und öffentliche Typen als dauerhafte Prüfungen in die vorhandene Werkzeugkette übernehmen.

**Type:** task

**Plan:** [Umsetzungsplan · C](../../architecture/specs/plugin-app-core.md#c-gemeinsamer-stand) · [Review · M1–M3](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** prozesse-und-zusammenbau/15, erweiterungen/49

**Status:** needs-triage

## Umfang

Gemeinsamer Integrationsstand aus #288 und #289. An tests/lint/zone-der-erweiterungen.test.ts, richtungen.test.ts und die Prüfungen aus #289 anschließen. Die Standvergleiche unter research dienen nur zur Herleitung. Die CI muss ohne fremde Branches und ohne die alten Commit-IDs auskommen.

## Abnahmekriterien

- [ ] Negativfälle für direkte, umbenannte und erneut exportierte Fremdimporte schlagen fehl. Die vorgesehene Liste und der Port bleiben erlaubt.
  - Prüfung: review · Die vier Sonderwege aus M3 sind ausgeschlossen. Ein legitimer Import über den veröffentlichten Einstieg besteht. · manual
- [ ] Ein Vertragstest prüft die reale Form des Kernkontexts sowie die Bereinigung bei Startfehlern.
  - Prüfung: review · Ein absichtlich zusätzlich übergebener Port lässt den Test scheitern, das korrekte Objekt besteht. · manual
- [ ] Die Architekturübersicht und das Rezept für ein neues Kern-Plugin nennen Zuständigkeit, erlaubten Weg und zugehörigen Test.
  - Prüfung: review · Die Beispielerweiterung braucht keine neue Ausnahme und keinen globalen App-Zugriff. · manual

## Comments

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
