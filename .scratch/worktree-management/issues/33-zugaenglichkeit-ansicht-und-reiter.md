---
stage: build
---

# 33: Zugänglichkeit von Ansicht und Reiter

**What to build:** Gesperrte Schritte, Abschnitte, Reiterzeilen und der Rückweg sind mit Tastatur und Screenreader bedienbar.

**Type:** task

**Blocked by:** 28, 29, 32

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht (Recherche und Clickdummy, 2026-12-14)“; [Clickdummy](../prototype/worktree-ansicht/README.md) (Ticket 27); [Informationsarchitektur](../research/worktree-ansicht-redesign/informationsarchitektur.md). Aus STORY-06.

## Abnahmekriterien

- [ ] Gesperrte Schritte und Aktionen sind mit Tab erreichbar, ihr Name nennt den Grund.
- [ ] Die Zeilen der Reiterliste haben eine passende Rolle (WCAG 4.1.2); Pfeiltasten, Enter und Umschalt+F10 wie bisher.
- [ ] Der Rückweg über Ansicht und Diff ist eine benannte `nav`.
- [ ] Wechselt der Schritt, sagt eine höfliche Live-Region den neuen an (WCAG 4.1.3).
- [ ] Unit-Tests für Rollen und Namen.

## Comments

**2026-12-15:** Gebaut in Welle 3 (10e3542c9), Prüfung am Ende. Der Reiter ist ein `tree` mit `treeitem`. Offen: die `nav` im Kopf des Diffs, sobald Ticket 30 übernommen ist. Im Menü ⋯ bleiben Einträge gesperrt ohne Grund, die nicht durch Sessions oder Terminals gesperrt sind (Q38).

**2026-12-15:** `nav` im Kopf des Diffs ergänzt (4503c2072).
