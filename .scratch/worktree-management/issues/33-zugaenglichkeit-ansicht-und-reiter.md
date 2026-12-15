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
