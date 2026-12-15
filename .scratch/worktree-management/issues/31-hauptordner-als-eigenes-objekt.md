---
stage: build
---

# 31: Hauptordner als eigenes Objekt

**What to build:** Die Ansicht des Hauptordners hat eine eigene Gestalt statt der eines Worktrees mit Lücken: Branch, ob er Basis ist, seine Sessions und offenen Änderungen.

**Type:** task

**Blocked by:** 29

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht (Recherche und Clickdummy, 2026-12-14)“; [Clickdummy](../prototype/worktree-ansicht/README.md) (Ticket 27); [Informationsarchitektur](../research/worktree-ansicht-redesign/informationsarchitektur.md). Aus STORY-03; Q47, Q48, Q52.

## Abnahmekriterien

- [ ] Kopf: „Hauptordner“, darunter Branch · „Basis von n Worktrees“ (wenn zutreffend) · „offene Änderungen“ als Wort; nur die Werkzeuge, kein Schritt, kein Zusammenführen, Aufräumen oder Entfernen.
- [ ] Darunter seine Session-Karten, dann „Offene Änderungen“ und „n beendet“ zum Zuklappen; keine Commit- und Dateiliste, keine Liste der Worktrees.
- [ ] Neues Wort im Katalog de und en: „Basis von n Worktrees“.
- [ ] Unit-Tests; E2E angepasst.

## Comments

**2026-12-15:** Gebaut in Welle 3 (d3225d056), Prüfung am Ende. Ohne offene Änderungen steht „sauber“ da, wie im Clickdummy; nicht gelesen oder nicht lesbar: kein Wort.
