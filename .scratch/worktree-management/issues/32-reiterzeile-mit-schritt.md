---
stage: build
---

# 32: Reiterzeile mit denselben Feldern und dem Schritt

**What to build:** Jede Zeile im Reiter „Worktrees“ zeigt dieselben Felder in derselben Reihenfolge wie der Kopf der Ansicht, mit dem Schritt als Wort.

**Type:** task

**Blocked by:** 28

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht (Recherche und Clickdummy, 2026-12-14)“; [Clickdummy](../prototype/worktree-ansicht/README.md) (Ticket 27); [Informationsarchitektur](../research/worktree-ansicht-redesign/informationsarchitektur.md). Aus STORY-04, STORY-05.

## Abnahmekriterien

- [ ] Zeile: Name, Faktenzeile wie in 28 (bricht zwischen Fakten um, nicht mitten im Wort) · Besitzer, `Branch ← Basis`, „→ Schritt“ als Wort oder mit Sperrgrund; nur Felder der Worktree-Liste, keine Commit- oder Dateizahlen.
- [ ] Bis zu zwei Sessions, „braucht dich“ zuerst, dann „+n“; „Zusammengeführt (n)“ bleibt unten.
- [ ] Der Schritt steht als erster Eintrag im Menü ⋯ und im zugänglichen Namen der Zeile; der Knopf „Aufräumen“ in der Zeile entfällt.
- [ ] „n Commits zurück“ statt „Basis n neuer“.
- [ ] Unit-Tests; E2E angepasst.

## Comments

**2026-12-15:** Gebaut in Welle 2 (5cb45f02b), Prüfung am Ende. Der Schritt bricht in schmaler Leiste um statt abzuschneiden, damit der Sperrgrund lesbar bleibt.
