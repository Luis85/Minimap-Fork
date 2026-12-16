---
stage: build
---
# 01: Seite „Systemmonitor“ mit den Prozessen von Electron

**What to build:** Eine app-weite Seite im Hauptbereich zeigt die Prozesse von Electron (Hauptprozess, Fenster, GPU, Hilfsprozesse, Worker) mit CPU, Speicher, Art als Wort, Summe und einem Verlauf von 60 s, alle 2 s aktualisiert, solange sie sichtbar ist.

**Type:** task

**Status:** ready-for-agent

Plan: [spec.md](../spec.md).

## Abnahmekriterien

- [ ] Werte über einen Port (Adapter mit `app.getAppMetrics()` unter `src/main/adapters/electron/`), nicht aus `diagnostics.ts` kopiert; Ersatz in `tests/fakes/` und Beispieldaten für `dev:web`.
- [ ] Vertrag `monitor.*` mit Schemas; Abo über `poll`, das endet, wenn die Seite zu ist oder das Fenster verborgen (Test mit falscher Uhr: keine Messung ohne Abo).
- [ ] Seite im Register `pages.ts` und `MainPages.vue`; Eintrag im Menü „Diagnose“, Befehl im Register mit Kürzel (Rezept `docs/howto/menuebefehl-mit-kuerzel.md`).
- [ ] Texte de und en; Werte und Art als Wort, keine Farben für Bewertungen; Tastatur vollständig, Tabelle mit Überschriften für Screenreader.
- [ ] Live geprüft mit `npm run live`.

## Comments

2026-12-16: Gebaut in Welle 1, Prüfung am Ende (Commits f6d0a9560, 181d5abd4, cf00a5de6). check:fast gegen origin/main grün (9644 bestanden, 25 übersprungen). Kriterium „live geprüft“ steht aus (Orchestrator am Ende). Auslegungen zur Abnahme: Kürzel Strg+Umschalt+J (M, P, S, T, U vergeben); Prozesse aus `utilityProcess.fork` heißen „Hilfsprozess“, die übrigen Dienste von Chromium „Worker“; jeder Renderer gilt als „Fenster“, auch Seiten im Studio. Die Seite wird direkt importiert (Fokus auf der Überschrift), `npm run budget` zeigt am Ende, ob der Einstieg reicht. Im Vertrag nur `minValue(0)` statt `finite`, endliche Werte sichert der Adapter.
