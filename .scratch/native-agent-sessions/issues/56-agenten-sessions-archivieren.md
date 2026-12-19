# 56: Agenten-Sessions archivieren und wiederherstellen

**What to build:** Agenten-Sessions bekommen ein Archiv wie Terminal-Sessions. Eine beendete Agenten-Session lässt sich archivieren und wiederherstellen; archivierte stehen unter „Archiviert“. Heute hat das Register der Agenten-Sessions keinen Archivzustand (`native-overview.ts` setzt `archived: false`), und Archivieren ist für sie ausgeblendet (`commands.ts`, `use-session-tree-menu.ts`).

**Type:** feature

**Blocked by:** 55

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Das Register der Agenten-Sessions speichert, ob eine Session archiviert ist; gespeicherte Einträge ohne die Angabe gelten als nicht archiviert (Valibot, Vorgabe bei fehlendem Feld).
- [ ] Neue Routen im Vertrag archivieren und stellen eine Agenten-Session wieder her, mit Ergebnis statt Ausnahme (`busy`, `gone` als geschlossene Gründe). Archivieren geht nur bei einer beendeten Session.
- [ ] Die Übersicht liefert `archived` aus dem Register; archivierte Agenten-Sessions stehen unter „Archiviert“, nicht unter „Beendet“.
- [ ] Archivieren und Wiederherstellen stehen dort, wo sie bei Terminal-Sessions stehen (Session-Baum einzeln und „Alle archivieren“, Liste „Beendet“, Kachel), und im ⋯ der Kopfzeile einer beendeten Agenten-Session (aus 55).
- [ ] „Verlauf lokal löschen“ bleibt für beendete und archivierte Agenten-Sessions.
- [ ] Tests: Register (alter Stand ohne Feld, archivieren, wiederherstellen, Speicherfehler), Routen, Übersicht, Menüs; der Test „bietet für native Verläufe weder einzelnes noch gemeinsames Terminal-Archivieren an“ wird ersetzt.

## Comments

- 2026-12-19: Entschieden: ein echtes Archiv statt nur „Verlauf lokal löschen“.
