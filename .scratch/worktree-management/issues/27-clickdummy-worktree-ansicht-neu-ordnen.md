---
stage: build
---

# 27: Clickdummy: Worktree-Ansicht und Reiter neu ordnen

**What to build:** Ein klickbarer Clickdummy (Skill `ui-clickdummy`) zeigt die neu geordnete Worktree-Ansicht mit dem Block „Zustand und Schritt“, den Hauptordner als eigenes Objekt und den Reiter „Worktrees“ mit denselben Feldern, in allen Zuständen.

**Type:** prototype

**Status:** ready-for-human

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht“ (Q43–Q46); [Informationsarchitektur](../research/worktree-ansicht-redesign/informationsarchitektur.md).

## Abnahmekriterien

- [ ] Clickdummy unter `.scratch/worktree-management/prototype/worktree-ansicht/` im echten Stil der App.
- [ ] Ansicht von oben nach unten: Rückweg und Name, „Zustand und Schritt“ mit Faktenwörtern (nie „bereit“), genau einem Primärknopf oder Sperrgrund als Wort, Werkzeuge eine Ebene tiefer; Sessions, die dich brauchen; Commits, geänderte Dateien, offene Änderungen; weitere Sessions; „n beendet“.
- [ ] Schritt je Zustand nach der Tabelle der Informationsarchitektur, mit „Ticket in Prüfung“ (Q46) und ohne Schritt bei offenem Ticket (Q45).
- [ ] Sessions als Raster (A) und als kompakte Zeilen (B), umschaltbar (Q44).
- [ ] Hauptordner als eigene Gestalt ohne Schritt, ohne Commit- und Dateiliste, ohne Liste der Worktrees.
- [ ] Reiter mit denselben Feldern in derselben Reihenfolge wie der Block „Zustand und Schritt“, Schritt auch im Menü ⋯; ein Wort für den Abstand zur Basis.
- [ ] Datensatz mit vielen Worktrees und langen Namen.

## Comments

**2026-12-14:** Runde 1 gebaut: [Clickdummy](../prototype/worktree-ansicht/clickdummy.html), [README](../prototype/worktree-ansicht/README.md) mit Hash-Links je Zustand. Offen für den PO: „braucht dich“ vor oder nach dem Block „Zustand und Schritt“; neue Wörter „Ticket offen“, „Ticket in Prüfung“, „Basis von n Worktrees“; Faktenzeile (Commit, Zeit, Ordner) und Statuszähler entfallen.
