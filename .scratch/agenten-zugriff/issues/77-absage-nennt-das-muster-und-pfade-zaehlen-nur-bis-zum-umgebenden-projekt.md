---
stage: refine
---

# 77: Die Absage nennt das Muster, und Pfade zählen nur bis zum umgebenden Projekt

**What to build:** Bekommt ein Agent eine Datei wegen der Liste „Dateien mit Zugangsdaten“ nicht, sagt die Absage, welches Muster zugeschlagen hat. Ein Pfad wie `secrets/` zählt nach oben nur noch bis zum umgebenden Projekt, nicht bis zur Wurzel des Laufwerks.

**Type:** task

**Blocked by:** agenten-zugriff/73

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 331, 360

Seit agenten-zugriff/73 heißt der Grund an jeder Tür `credential-file`, ohne Zusatz; die Beschreibung der Operationen nennt den Ort der Liste. Liegt das Projekt in einem Ordner, dessen Name in der Liste steht (`~/secrets/projekt` mit `secrets/`), ist es für jeden außer dem Besitzer ganz zu, und niemand sieht, warum. Minimap misst dort nach oben ohne Ende, weil es nicht weiß, ob der geöffnete Ordner Teil eines größeren Projekts ist (`src/shared/credential-list.ts`).

## Abnahmekriterien

- [ ] Die Absage nennt das Muster, das die Datei sperrt, über MCP, CLI, den Datei-Port der Erweiterungen und Ollama. Ein älterer Client liest daran vorbei.
  - Prüfung: standard · Test je Tür · manual
- [ ] Nach oben zählt ein Pfadmuster nur bis zum umgebenden Projekt: dem nächsten Ordner mit `.git` oder einer bekannten Umgebung. Ist der gesperrte Ordner selbst oder ein Ordner darin geöffnet, bleibt er zu; steht das umgebende Projekt nicht fest, ebenso.
  - Prüfung: critical · Test mit geöffnetem gesperrtem Ordner, Unterordner, Worktree und Projekt unter einem gleichnamigen Ordner · manual
- [ ] Löscht oder verschiebt ein anderer als der Besitzer einen ganzen Ordner, gilt für Namen aus der Liste dasselbe wie für Pfade, oder die Grenze steht in der Dokumentation.
  - Prüfung: critical · Test mit `app/.env` beim Löschen von `app` · manual
- [ ] Der Laufwerksbuchstabe unter Windows zählt nicht als Ordner: `c/` sperrt nicht alles auf `C:`.
  - Prüfung: standard · Test mit Windows-Pfaden · manual

## Comments

- 2026-12-27: Angelegt nach der Prüfung von agenten-zugriff/73 durch die Leitung. Offen für die Triage: Darf jeder Aufrufer das Muster erfahren? Empfehlung: ja, den Namen der Datei darf er schon kennen; die übrige Liste bleibt ungenannt.
