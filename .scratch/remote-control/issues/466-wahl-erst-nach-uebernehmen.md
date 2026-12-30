# 466: Schließt das Projekt einer Idee, landet eine Wahl vor „So übernehmen“ im falschen Projekt

Area: [remote-control](../spec.md)

**What to build:** Solange „Neue Idee“ auf „So übernehmen“ wartet, lassen sich Rechte, Modell und Aufwand nicht ändern. Danach gilt jede Wahl für das Projekt, das dasteht.

**Blocked by:** None

**Type:** bug

**Status:** ready-for-agent

Verwandt: 449 (Wahl bleibt nach dem Neuladen)

## Was passiert

Gefunden von codex-1 auf `06b3d944c4`, gebaute Handyseite bei 390 und 320 Pixel, Rechner simuliert:

1. „Neue Idee“ für Projekt A mit „Erst fragen“ absenden, die Antwort bleibt aus.
2. A schließt, die Seite lädt neu. Das Formular nennt Projekt B und wartet auf „So übernehmen“.
3. Vorher „Alles erlauben“ wählen: Die Anzeige springt auf „Erst fragen“ zurück.
4. „So übernehmen“, A wieder öffnen, neu laden, A wählen: Dort steht „Alles erlauben“, obwohl es bei B gewählt wurde. Mit dem Modell geschieht dasselbe.

Gesendet wird dabei nichts von selbst, und die Berechtigung steht sichtbar im Formular. Auf `3cd0719c72` landete die Wahl ebenfalls in A; neu ist nur das Zurückspringen.

## Ursache

Belegt durch Lesen: `use-start-form.ts` gibt bis zur Bestätigung den Platz des geschlossenen Projekts als Ort der Wahl zurück, und `pick` in `use-start-choice.ts` schreibt dorthin.

## Abnahmekriterien

- [ ] Bis „So übernehmen“ oder bis zur Wahl eines Projekts sind die übrigen Felder gesperrt, und es ist zu erkennen, warum.
  - Prüfung: critical · Komponententest, bedient bei 320 und 390 Pixel
- [ ] Der Ablauf oben ändert in A weder Berechtigung noch Modell, auch nach dem Neuladen.
  - Prüfung: critical · Komponententest, rot auf `06b3d944c4`
- [ ] Erst bestätigen, dann wählen, wirkt nur in B.
  - Prüfung: standard · Komponententest

## Comments

- 30.12.2026, Projektleitung: Angelegt nach dem Fund von codex-1. Vor 0.1.0. Ob vor oder nach dem Merge von #372, entscheidet der Nutzer.
- 30.12.2026, Projektleitung: Vom Nutzer entschieden („erst beheben“): vor dem Merge, in #372.
