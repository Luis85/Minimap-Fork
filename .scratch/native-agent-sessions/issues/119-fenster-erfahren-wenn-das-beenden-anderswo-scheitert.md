---
stage: refine
---

# 119: Ein Fenster erfährt, wenn das Beenden anderswo scheitert

**What to build:** Wählt der Nutzer beim Beenden in einem Fenster „Verwerfen“ und bricht dann ein anderes Fenster oder die Frage nach laufenden Shells ab, vergisst das erste Fenster dieses „Verwerfen“. Heute bleibt es bis zum nächsten Tippen oder Schließen vorgemerkt.

**Type:** bug

**Blocked by:** 118

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9

Gefunden bei der Prüfung von 118. Seit 118 hebt ein Fenster „Verwerfen“ auf, wenn sein eigenes Schließen abbricht (`onStay` in `src/renderer/src/stores/editing.ts`). Hat es dem Beenden schon zugestimmt, meldet ihm der Hauptprozess (`src/main/windows/leave.ts`) nicht, dass die App doch offen bleibt. Endet seine Seite später ohne Rückfrage, etwa durch einen Absturz des Fensters, löscht es den Entwurf, den der Nutzer noch sieht.

## Abnahmekriterien

- [ ] Kommt das Beenden nach der Zustimmung eines Fensters nicht zustande, erfährt es das und hebt jedes vorgemerkte „Verwerfen“ auf: für Entwürfe von Arbeitsständen und von nativen Sessions.
  - Prüfung: critical · Test mit zwei Fenstern, das zweite bricht ab, danach Ende der Seite des ersten ohne Rückfrage · manual
- [ ] Dasselbe gilt, wenn der Nutzer den Entwurf einer nativen Session beim Schließen eines Feldes verwirft und danach bei einer Datei abbricht.
  - Prüfung: critical · Komponententest · manual
- [ ] Das Schließen und Beenden dauert dadurch nicht länger, und es kommt keine zusätzliche Rückfrage.
  - Prüfung: standard · Test · manual

## Comments

- 2026-12-28: Angelegt nach der zweiten Prüfung von 118. Der zweite Fall ist nur am Code gelesen, nicht nachgestellt.
