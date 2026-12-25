---
stage: build
---

# 02: Mit einer Vorlage beginnen

**What to build:** Beim Erstellen zwischen leerer Canvas und einer Vorschau aus der Vorlagenbibliothek wählen.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [whiteboard-vorlagen/spec.md](../spec.md), Entscheidungen 1, 3, 4, 8.

## Abnahmekriterien

- [ ] Eine statische Vorlage zeigt nur Name, Ziel, Gruppe, Vorlage und Vorschau. „Erstellen“ öffnet das Board unmittelbar.
- [ ] Auch bei einer Arbeitsvorlage bleibt der Arbeitsablauf zunächst aus. Ohne ausdrückliche Auswahl entstehen weder Rollen noch Tickets oder Sessions.
- [ ] Die Kopie hat einen eigenen Namen und lässt sich unabhängig bearbeiten.
- [ ] Fehlende Vorlagen führen zu einer neuen Auswahl ohne Datenverlust.
- [ ] Ohne mitgelieferte oder eigene Vorlagen funktioniert die leere Erstellung. Die Erstellung prüft die Bezüge am Ziel erneut und zeigt vor dem Ersetzen eine Vorschau.

## Comments

[Clickdummy](../../whiteboards/prototype/bibliothek/clickdummy.html) · [Rundgang](../../whiteboards/prototype/bibliothek/README.md)

15.12.2026 · Übergabe an den Autopilot. Statische Kopie ohne Ausführung.

18.12.2026 · Gebaut in Welle 6 des Umsetzungslaufs (`feature/whiteboards`), Commits 593478fc1,568a89e27,ae618b330. Prüfung am Ende.

25.12.2026 · Kriterium 1 nennt jetzt auch „Ziel“, das `whiteboard-canvas/02` im Dialog verlangt (Entscheidung des Nutzers).
