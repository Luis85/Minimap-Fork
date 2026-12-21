---
stage: build
---

# 17: Lokalen PR mit GitHub verbinden

**What to build:** Den GitHub-Zugang des nativen Chats für explizite Veröffentlichung und Verknüpfung nutzen.

**Type:** task

**Blocked by:** 07

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Vorschau benennt Konto, Repository, Quelle, Ziel und Inhalte. Forks sowie PRs ohne Arbeitsstand sind abgedeckt.
- [ ] Ein unveröffentlichter Draft bleibt bis zur ausdrücklichen Veröffentlichung lokal. Verknüpfen erhält den Favoriten und führt die Listenzeilen zusammen.
- [ ] Ziel, Branches und veröffentlichter Stand werden geprüft. Push und Veröffentlichung haben getrennte Bestätigungen.
- [ ] Ein vorhandener PR kann verbunden und getrennt werden. Lokale ID, Nummer und Verlauf bleiben auch offline erhalten.

## Comments

Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).

2026-12-21 · [Interview](../specs/entscheidungen.md), Fragen 77–79.

2026-12-21 · Welle 4 · 96853722a · Getrennte Vorschau für Push, Veröffentlichung, Kopplung und Trennung. Getestet mit simuliertem GitHub. Kein echter Push in ein Test-Repository. Für Schreibaktionen sind origin, gh-Konto und übereinstimmende Spitzen erforderlich. [Prüfstand von PR 112](../specs/pruefung.md).
