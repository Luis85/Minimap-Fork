# 01: Test: Agenten arbeiten nur mit Werkzeugen von Minimap

**What to build:** Ein Versuch zeigt, ob Claude Code und Codex ohne ihre eigenen Werkzeuge, nur mit denen von Minimap, ähnlich gut, schnell und günstig arbeiten.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** research

**Status:** ready-for-agent

## Hinweise

- Nur Wegwerf-Code unter `research/01/`, nichts unter `src/`. Die Einstellungen des Nutzers bleiben unverändert.
- Als Werkzeuge genügen die fünf aus `src/main/local-agent/` hinter einem MCP-Server und ein einfaches `bash`, in einem Wegwerf-Projekt.
- Die Läufe verbrauchen das Kontingent des Nutzers. Vor dem ersten Lauf nennt das Ticket Zahl und Modell der Läufe, und der Nutzer sagt Ja.

## Abnahmekriterien

- [ ] Für Claude Code und Codex steht je Version fest, ob sich alle eigenen Werkzeuge abschalten lassen und mit welchen Startargumenten. Was übrig bleibt, ist genannt.
  - Prüfung: review · Protokoll der gemeldeten Werkzeuge je Anbieter · manual
- [ ] Mindestens drei gleiche Aufgaben (lesen und erklären, eine Änderung über mehrere Dateien, Test ausführen und beheben) liefen je Anbieter mit eigenen und mit Werkzeugen von Minimap.
  - Prüfung: review · Ergebnis, Dauer, Tokens und Zahl der Aufrufe je Lauf · manual
- [ ] Was verloren geht, ist aufgezählt, etwa Diffs, Freigaben, Unteragenten oder Websuche.
  - Prüfung: review · Liste mit Beleg · manual
- [ ] Der Bericht empfiehlt weiterbauen, anpassen oder lassen, nennt seine Zuversicht und trennt Gemessenes von Vermutetem. Ob Gemini mitkommt, steht darin.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
