---
stage: build
---

# 07: PR-Detailseite mit Kontext und Vergleich

**What to build:** Dasselbe Detail aus Arbeitsstand und Übersicht öffnen. Überblick und Änderungen beziehen sich auf das gewählte Inkrement.

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Q111 · „Stufe“ erscheint als beschriftete Auswahl im Kopf. Beim Wechsel zwischen Entwicklung und Review über die Reiter bleibt die Stufe unverändert. Eingaben in der Diskussion bleiben je PR getrennt.

- [ ] Alle sechs Tabs verwenden denselben Kopf und PR-Composer. Die hervorgehobene Aktion passt zur Stufe. Die Diskussion trennt private und ausgehende Beiträge.
- [ ] Das Detail lässt sich auch für reine GitHub-PRs aus dem Sidepanel öffnen. Der Favoritenstatus ist in allen Ansichten synchron. Fehlende lokale Arbeitskopien verhindern nur lokale Aktionen.
- [ ] Kopf, Quell- und Zielbranch, Stufe, Verantwortung und Blocker passen zum PR. Arbeitsstand, Tickets, Sessions und Übergaben sind erreichbar.
- [ ] Öffnen bleibt lesend. Fortsetzen zeigt Ziel-Worktree und mögliche Änderungen durch continue-pr vor Ausführung. Andere PRs bleiben unberührt.
- [ ] Der Diff vergleicht gemeinsamen Vorfahren und Quellspitze. Lokale Änderungen, leerer Draft, Binärdatei und fehlende Basis sind unterscheidbar. Ein Zielwechsel entwertet die Freigabe.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).

2026-12-21 · [Interview](../specs/entscheidungen.md), Fragen 35–46.

2026-12-21 · Welle 2 · b100695c5 · Sechs Ansichten, Stufenauswahl und Branchvergleich. Im Electron-Test blieb die Stufe Design beim Öffnen des Review-Reiters unverändert. Den Vergleich großer Änderungen zusätzlich prüfen. [Prüfstand von PR 112](../specs/pruefung.md).
