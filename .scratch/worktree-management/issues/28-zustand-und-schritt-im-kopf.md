---
stage: build
---

# 28: Zustand und nächster Schritt im Kopf der Worktree-Ansicht

**What to build:** Unter dem Namen eines Worktrees steht sein Zustand in Faktenwörtern und genau ein Schritt seines Lebenszyklus als Primärknopf oder, wenn gesperrt, mit Grund als Wort; Werkzeuge und weitere Aktionen stehen eine Ebene tiefer.

**Type:** task

**Blocked by:** none

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht (Recherche und Clickdummy, 2026-12-14)“; [Clickdummy](../prototype/worktree-ansicht/README.md) (Ticket 27); [Informationsarchitektur](../research/worktree-ansicht-redesign/informationsarchitektur.md). Entscheidungen Q43, Q45, Q46, Q52; aus STORY-01, STORY-05, STORY-08.

## Abnahmekriterien

- [ ] Eine reine Funktion in `src/shared` leitet aus `WorktreeView`, den Angeboten und dem Ticket des Besitzers den Schritt ab, nach der Tabelle der Informationsarchitektur (Vorbereiten, Zusammenführen …, Aufräumen, Worktree entfernen …, Eintrag entfernen …, keiner), mit Sperrgrund aus den Sessions, die den Worktree halten. Kein neuer Git-Befehl. Name nicht `nextStep` (belegt in `worktree-cleanup.ts`).
- [ ] Faktenzeile unter dem Namen: Fortschritt · offene Änderungen · Ticket (erledigt, in Prüfung, offen) · „n Commits zurück“ · nicht vorbereitet, dann Besitzer und `Branch ← Basis`. Nie „bereit“. „offene Änderungen“ verdeckt „n Commits voraus“ nicht mehr.
- [ ] Der Schritt ist der eine Primärknopf der Ansicht; „Neue Session“ wird sekundär (Q43). Ohne Schritt ist nichts hervorgehoben, auch nicht bei „n Commits voraus · Ticket offen“ und „sauber“ (Q45).
- [ ] Ein gesperrter Schritt bleibt sichtbar und fokussierbar (`aria-disabled`) und nennt den Grund („Aufräumen · 1 Session läuft“).
- [ ] „Ticket in Prüfung“, wenn das Ticket in einer Prüfspalte steht, gelesen aus dem Board (Q46), mit „Zusammenführen …“ als Schritt.
- [ ] Werkzeuge leise daneben: Im Explorer öffnen, Im Terminal öffnen, Pfad kopieren und die nicht hervorgehobenen Aktionen; dieselben Einträge wie im Menü ⋯ des Reiters.
- [ ] Die Faktenzeile aus Q35 (Commit, Zeit, Ordner) und die Statuszähler entfallen in der Ansicht eines Worktrees (Q52). Vor dem ersten Lesen steht „Zustand unbekannt“ statt eines Schritts.
- [ ] Neue Wörter im Katalog de und en: „Ticket offen“, „Ticket in Prüfung“; „n Commits zurück“ als einziges Wort für den Abstand zur Basis.
- [ ] Unit-Tests für die Funktion (jeder Zustand der Tabelle) und die Komponente; E2E `tests/e2e/fake/23-worktrees.e2e.mjs` angepasst.

## Comments

**2026-12-15:** Gebaut in Welle 1 (9464c9d93, dbb576338, c7750eddb), Prüfung am Ende. Fehlt der Ordner, lässt der Kopf Explorer und Terminal weg, das Menü zeigt sie gesperrt. „Nicht vorbereitet“ geht vor „zusammengeführt“.
