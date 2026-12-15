---
stage: build
---

# 34: Commits zum Aufklappen mit Nachricht und Dateien

**What to build:** Ein Commit in der Ansicht eines Worktrees klappt auf zu seiner Nachricht und den Dateien, die er geändert hat; jede Datei öffnet sich oder zeigt ihren Diff in diesem Commit.

**Type:** task

**Blocked by:** 29, 30

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht (Recherche und Clickdummy, 2026-12-14)“; [Clickdummy](../prototype/worktree-ansicht/README.md) (Ticket 27). Entscheidung Q55.

## Abnahmekriterien

- [ ] Jede Commit-Zeile ist ein Knopf mit Pfeil (`aria-expanded`, Enter und Leertaste); aufgeklappt bleibt bis zum Wechsel des Worktrees, nicht gemerkt.
- [ ] Aufgeklappt: der Rest der Nachricht ohne Betreff in Mono mit den Zeilenumbrüchen des Autors (leer: nichts), darunter die Dateien des Commits als Zeilen wie in „Geänderte Dateien“ (Art, Zeilen dazu und weg, `alt → neu`).
- [ ] Klick auf eine Datei öffnet sie wie nach Q53; ± öffnet den Diff dieser Datei in diesem Commit, Vergleich im Kopf „Commit <kurz>“.
- [ ] Nachricht, Dateien und Diff je Commit nur lesend, mit Namen am Port, gelesen erst beim Aufklappen bzw. Öffnen; Befehle wie in ADR 0016, „Inhalt eines Commits“ (nur Hashes aus der Liste, Pfade aus der Liste des Commits, einmal je Hash gelesen).
- [ ] Unit-Tests für Leser, Adapter, Route und Komponente; ein E2E-Fall.

## Comments

**2026-12-15:** Gebaut in Welle 4 (55ce9d165, 9d10468f0, 9630c1881), Prüfung am Ende. Der Hauptprozess prüft Hashes gegen die zuletzt gelesene Liste der Ansicht.
