# 352: Worktree und Pull Request beim neuen Chat einstellen

**What to build:** Beginnt man einen neuen Chat, stehen in der ersten Zeile des Eingabefelds zwei Einstellungen: wo er arbeitet und ob ein Pull Request dazu entsteht. Vorbelegt ist, was in den Einstellungen des Geräts steht.

**Type:** task

**Blocked by:** 351

**Status:** needs-triage

Meldung: FB-134 · Verwandt: 284 (keine Wahl des Orts, wird hiermit zurückgenommen), 212 und 249 („PR erstellen“), 296 (Start zeigt Schritte), 45 (Vorgaben für neue Chats)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026 zur ersten Reihe: „Worktree und PR Settings bei neuer Session“ (ganzes Zitat in 351)

**Nutzen:** Man entscheidet beim Schreiben, ob der Agent getrennt arbeitet und seine Arbeit gleich als Pull Request sichtbar wird, ohne in die Einstellungen zu wechseln.

## Befund

**Belegt** (nur gelesen):

- 284 hat die Wahl von Ordner, Branch und Worktree auf Wunsch des Nutzers aus dem Feld entfernt. Mit der ersten Zeile des aktiven Felds will er sie wieder, als ruhige Einstellung statt als Frage vor dem Schreiben.
- Der Auftrag an den Rechner kennt weiter Hauptordner, neuen Worktree und „Idee mit Draft-PR“; die Vorgabe je Gerät gibt es in den Einstellungen (`StartDefaults.vue`).
- Einen Chat mit eigenem Worktree und gleich angelegtem Pull Request ohne den Weg über die Idee gibt es nicht.

## Entscheidung

Der Nutzer am 28.12.2026: „PR Settings“ umfasst kein Pull Request oder ein Entwurf, dazu der Ziel-Branch (a). Titel, Reviewer und Labels gehören nicht dazu.

## Abnahmekriterien

- [ ] Beim neuen Chat stehen in Zeile 1 „Worktree“ und „Pull Request“ mit ihrem aktuellen Wert. Ohne Zutun gilt die Vorgabe des Geräts, und man kann sofort losschreiben.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Zur Wahl stehen Hauptordner und neuer Worktree. Arbeitet im Hauptordner schon jemand, steht das vor dem Senden da.
  - Prüfung: standard · Komponententest
- [ ] Zur Wahl stehen kein Pull Request oder ein Entwurf mit Ziel-Branch. Ein Entwurf verlangt einen Worktree; die Auswahl stellt das sichtbar mit um.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Der Pull Request entsteht erst, wenn es etwas zu veröffentlichen gibt. Vor dem Senden steht da, dass etwas auf GitHub erscheint und ob das Repository öffentlich ist.
  - Prüfung: critical · Test am Hauptprozess, Komponententest
- [ ] Ohne das Recht dazu ist die Einstellung gesperrt und nennt den Grund. Der Rechner prüft es erneut.
  - Prüfung: critical · Vertragstest
- [ ] Im offenen Chat fehlen beide Einstellungen.
  - Prüfung: standard · Komponententest
- [ ] Der Start zeigt seine Schritte wie in 296, und ein Scheitern verliert den Text nicht.
  - Prüfung: critical · Komponententest

## Comments

- 28.12.2026, Feedback: Annahme: Eine Wahl gilt für diesen einen Chat und ändert die Vorgabe des Geräts nicht.
- 28.12.2026, Projektleitung: Angenommen, nach dem Umbau; gemeinsame Planung mit 268, zuerst Clickdummy.
- 28.12.2026, Feedback: Der Nutzer: „kein clickdummy, mach die änderungen vor release“. Gilt mit 351 zusammen.
- 28.12.2026, Projektleitung: Freigegeben, ohne Clickdummy, vor dem Release 0.1.0. Eigener Pull Request nach #372; Reihenfolge 356 mit 351, 353, 352.
- 28.12.2026, Projektleitung: Entscheidung des Nutzers: erst nach 0.1.0, weil der Session-Kern den Start eines Chats danach neu baut. Freigabe darum zurückgenommen.
- 28.12.2026, Feedback: Der Nutzer hat entschieden, dass dieses Ticket nach 0.1.0 kommt (vorher: vor 0.1.0).
