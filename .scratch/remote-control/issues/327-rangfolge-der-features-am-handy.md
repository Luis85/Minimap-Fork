---
stage: verify
---

# 327: Rangfolge von Epics und Features am Handy ändern

**What to build:** In „Meine Reihenfolge“ ordnet Ziehen Epics untereinander und Features in ihrem Epic. Es ist dieselbe Rangfolge wie am Rechner.

**Type:** task

**Blocked by:** 318, 325

**Status:** ready-for-agent

Meldung: FB-118 · Verwandt: 318 (Geste), 325, 265 (keine stillen Änderungen im Hauptordner), workflow-board/60, 61

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Ansicht „Features“ (`prototype/backlog-konzept/features.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Was als Nächstes drankommt, lässt sich auch unterwegs bestimmen.

## Befund

- Punkt P3, Entscheidung F7. Die Rangfolge steht in `.minimap/workflow.json` (`epics`, deren `features`, `looseFeatures`); der Rechner ändert sie über `src/shared/workflow/priority-moves.ts`.
- Schreibt das Handy sie, entsteht am Rechner eine uncommittete Änderung im Repository.
- Ein Epic ohne Eintrag in der Konfiguration lässt sich auch am Rechner nicht ordnen.

## Abnahmekriterien

- [x] Vor dem Bau legt die Projektleitung fest, was mit der uncommitteten Änderung an `.minimap/workflow.json` geschieht.
  - Prüfung: critical · review
- [ ] „Meine Reihenfolge“ zeigt die Rangfolge vom Rechner. Eine Änderung hier erscheint dort und umgekehrt.
  - Prüfung: critical · Test am Hauptprozess · Nutzer
- [x] Ziehen geht nur für Epics untereinander und Features in ihrem Epic. Lücken öffnen sich nur an erlaubten Stellen, das Epic wechselt nie.
  - Prüfung: critical · Unit-Test
- [x] „Übergreifend“, „Ohne Epic“ und Arbeit unter einem Feature lassen sich nicht ziehen.
  - Prüfung: standard · Komponententest
- [ ] Danach steht da: „Rangfolge geändert. Gilt auch am Rechner und für den Autopiloten.“ mit „Rückgängig“.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Hat sich die Datei inzwischen geändert, überschreibt das Handy nichts und sagt es. Das gilt auch für „Rückgängig“.
  - Prüfung: critical · Test am Hauptprozess
- [x] Ändern braucht dasselbe Recht wie am Rechner; ohne es ist die Liste nur zu lesen.
  - Prüfung: critical · Test am Hauptprozess
- [x] „Nach ganz oben“ im Menü tut dasselbe ohne Ziehen.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Entscheidung der Projektleitung nötig. Vorschlag: Die Änderung bleibt uncommittet wie beim Ordnen am Rechner; der Hinweis nach dem Ablegen macht sie sichtbar.
- 27.12.2026, Feedback: Laut Konzept der letzte Schritt.
- 27.12.2026, Projektleitung: Freigegeben, als letzter Schritt. **Regel:** Die Änderung an `.minimap/workflow.json` bleibt uncommittet, wie beim Ordnen am Rechner. Es gibt keinen automatischen Commit oder Push; der Hinweis nach dem Ablegen macht sie sichtbar. Das widerspricht 265 nicht, weil hier der Mensch ordnet und kein Agent.
- 28.12.2026, Umsetzung: Gebaut, noch nicht gepusht; Kriterien hake ich nach grüner CI ab. Bild: `bilder/327-rangfolge.png` (Rangfolge, beim Ziehen, danach, Englisch bei 320 px).
  - **Schreiben:** neue Geräteoperation `remote.rank-backlog` mit dem Recht „Steuern“, demselben Zugriff wie „Workflow konfigurieren“ am Rechner. Sie nutzt `priority-moves.ts` und das Speichern des Boards. Die Änderung an `.minimap/workflow.json` bleibt uncommittet.
  - **Nichts überschreiben:** Jeder Schritt nennt den Stand der Konfiguration, den das Handy sah. Hat sich irgendetwas daran geändert, auch nur eine Spalte, schreibt der Rechner nichts, und das Handy sagt es. „Rückgängig“ gilt nur für den letzten Schritt und nur, solange niemand danach etwas änderte.
  - **Sortierung:** „Meine Reihenfolge“ gibt es jetzt auch bei den Features; die Wahl teilen sich beide Ansichten. In „Letzte Aktivität“ sagt ein langer Druck, wo Ziehen geht. „Nach ganz oben“ geht aus beiden und zeigt danach die Rangfolge.
  - **Nicht zu ordnen:** „Übergreifend“, „Ohne Epic“ samt den Features darin, Arbeit, und Epics ohne Eintrag in der Konfiguration samt ihren Features, wie am Rechner.
  - **Grenze:** Eine Änderung am Rechner steht am Handy nach höchstens rund einer Minute da. Wer vorher zieht, bekommt die Meldung und sieht dann den neuen Stand.
- 28.12.2026, Umsetzung: Grün auf `42636e9eb4` (Lauf 52282833292) und in der App. Kriterien 2 und 5 prüft noch der Nutzer am iPhone.
