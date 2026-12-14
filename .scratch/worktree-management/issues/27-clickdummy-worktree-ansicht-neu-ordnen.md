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
- [ ] Ansicht von oben nach unten: Rückweg und Name, „Zustand und Schritt“ mit Faktenwörtern (nie „bereit“), genau einem Primärknopf oder Sperrgrund als Wort, Werkzeuge eine Ebene tiefer; Session-Karten; Commits, geänderte Dateien, offene Änderungen; „n beendet“.
- [ ] Schritt je Zustand nach der Tabelle der Informationsarchitektur, mit „Ticket in Prüfung“ (Q46) und ohne Schritt bei offenem Ticket (Q45).
- [ ] Session-Karten direkt unter „Zustand und Schritt“ (Q47).
- [ ] Commits, Geänderte Dateien, Offene Änderungen und „n beendet“ zum Zuklappen (Q48).
- [ ] Klick auf eine Datei öffnet ihren Diff mit Rückweg (Q49), Farbtöne nach Q50.
- [ ] Leere Abschnitte stehen zugeklappt (Q51).
- [ ] Hauptordner als eigene Gestalt ohne Schritt, ohne Commit- und Dateiliste, ohne Liste der Worktrees.
- [ ] Reiter mit denselben Feldern in derselben Reihenfolge wie der Block „Zustand und Schritt“, Schritt auch im Menü ⋯; ein Wort für den Abstand zur Basis.
- [ ] Datensatz mit vielen Worktrees und langen Namen.

## Comments

**2026-12-14:** Runde 1 gebaut: [Clickdummy](../prototype/worktree-ansicht/clickdummy.html), [README](../prototype/worktree-ansicht/README.md) mit Hash-Links je Zustand. Offen für den PO: „braucht dich“ vor oder nach dem Block „Zustand und Schritt“; neue Wörter „Ticket offen“, „Ticket in Prüfung“, „Basis von n Worktrees“; Faktenzeile (Commit, Zeit, Ordner) und Statuszähler entfallen.

**2026-12-14:** Runde 2 gebaut (Q47–Q49): Session-Karten oben, Variante B entfernt; Abschnitte zum Zuklappen; Diff einer Datei als Element-Detail. Offen: Farbtöne für hinzugefügte und entfernte Zeilen (`--green-bg` neu, DESIGN.md reserviert Grün für „frei“).

**2026-12-14:** PO: `--green-bg` ist in Ordnung (Q50), leere Abschnitte zu (Q51, eingebaut), Wörter und Wegfall von Faktenzeile und Statuszählern in Ordnung (Q52).
