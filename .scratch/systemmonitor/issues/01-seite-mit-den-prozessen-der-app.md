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
