---
stage: build
---

# 29: Session-Karten oben, Abschnitte zum Zuklappen

**What to build:** In der Ansicht eines Worktrees stehen die Session-Karten direkt unter dem Kopf, darunter Commits, Geänderte Dateien, Offene Änderungen und „n beendet“ als Abschnitte zum Zuklappen.

**Type:** task

**Blocked by:** 28

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht (Recherche und Clickdummy, 2026-12-14)“; [Clickdummy](../prototype/worktree-ansicht/README.md) (Ticket 27); [Informationsarchitektur](../research/worktree-ansicht-redesign/informationsarchitektur.md). Entscheidungen Q47, Q48, Q51.

## Abnahmekriterien

- [ ] Reihenfolge: Rückweg und Name, Zustand und Schritt, Session-Karten (Raster wie in „Alle Sessions“, „braucht dich“ zuerst, „Neue Session“ startet in diesem Worktree), dann die Abschnitte. Das Raster bleibt eines; Kacheln anderer Worktrees bleiben verborgen samt Terminal.
- [ ] Commits, Geänderte Dateien, Offene Änderungen und „n beendet“ sind Abschnitte mit Knopf (Pfeil, Titel, Zahl, `aria-expanded`); ab Werk offen, „n beendet“ zu; der Stand bleibt je Abschnitt in den Einstellungen des Renderers gemerkt.
- [ ] Ein Abschnitt mit 0 Einträgen steht zu; aufklappen geht, wird nicht gemerkt (Q51).
- [ ] Lange Commit-Betreffe schieben Autor, Zeit und Zeilenzahlen nicht mehr aus dem Bild (`worktree-details.css` mit fester Spalte `minmax(0, 1fr)`).
- [ ] Unit-Tests für die Komponenten; E2E angepasst.

## Comments

**2026-12-15:** Gebaut in Welle 2 (089ca2e78), Prüfung am Ende. „braucht dich“ steht vor der Karte „Neue Session“; „Gruppieren“ wirkt in der Ansicht eines Worktrees nicht. Der Stand der Abschnitte gilt für alle Worktrees gemeinsam.
