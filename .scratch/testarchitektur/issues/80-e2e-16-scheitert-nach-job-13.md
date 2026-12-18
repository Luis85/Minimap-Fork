# 80: E2E „Erweiterung mit laufender Arbeit abschalten“ scheitert nach Job 13

**What to build:** Der E2E-Fall `16 › Erweiterung mit laufender Arbeit abschalten` scheitert, wenn er in einem Lauf nach Job 13 kommt; allein läuft er grün. Er scheitert auch auf `main` (beobachtet bei den lokalen Läufen zu PR #114). Ursache finden und beheben.

**Type:** bug

**Status:** ready-for-agent

Verdacht: Die Journey 13 hinterlässt Zustand (Fenster, Sessions, Erweiterungen, Profil), den 16 erbt. Nachstellen: `node tests/e2e/run.mjs --files=13,16` nach `npm run build:e2e`; Regeln dazu in `docs/e2e-teststrategie.md` und `docs/howto/e2e-journey.md`.

## Abnahmekriterien

- [ ] Die Ursache ist gefunden und unter `## Comments` beschrieben (Journey, die Zustand hinterlässt, oder Zustand der App, der durchsickert).
  - Prüfung: review · Beschreibung mit dem Beleg aus einem roten Lauf · manual
- [ ] Sie ist behoben, in der Journey (Isolation) oder in der App (Zustand, der nicht durchsickern darf), ohne den Fall zu lockern.
  - Prüfung: standard · Diff; der Fall prüft weiter dieselbe Eigenschaft · manual
- [ ] `node tests/e2e/run.mjs --files=13,16` läuft zweimal hintereinander grün.
  - Prüfung: critical · Ausgabe beider Läufe unter `## Comments` · manual
- [ ] Es gibt keine neue Quarantäne und keine gelockerte Wartezeit.
  - Prüfung: standard · Diff der Quarantäneliste und der Zeitgrenzen · manual

## Comments
