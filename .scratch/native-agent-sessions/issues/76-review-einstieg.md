---
stage: build
---

# 76: M15 · Reviews aus dem Arbeitsstand öffnen und zurückkehren

**What to build:** Im Detail die zugehörigen Prüfungen aus dem vorhandenen Prüflistenbestand anzeigen. Die Prüfseite erhält einen optionalen Rücksprung zum Arbeitsstand.

**Type:** task

**Blocked by:** 60

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Vor Anschluss die Verfügbarkeit des Vertrags aus PR #68 im Zielstand nachweisen. Nur eine Prüfliste und ein Urteil je Ticket. Gleiches Ticket in zwei Arbeitsständen zeigt denselben Stand und zählt pro Arbeitsstand genau einmal.
- [ ] Zwei gleich nummerierte Tickets aus verschiedenen Features, separate Ordner und mehrere Worktrees getrennt auflösen. Unklare Treffer bleiben unzugeordnet. Gelöschte oder fehlende Quellen geben keine privaten Inhalte preis.
- [ ] Im Reiter „Reviews“ bleiben Arbeitsstände und Worktrees links sichtbar. Offene Prüftickets, entschiedene Tickets, fehlender Prüfstand und leerer Zustand sind klar unterscheidbar. Keine Ticketabnahme ohne Ticket.
- [ ] Auswahl öffnet die vorhandene Prüfseite mit ihrer Ticketliste. Zurück führt zum richtigen Reiter mit Fokus und Scrollposition. Aus dem Backlog bleibt der Rückweg dorthin erhalten. Bei verschwundenem Ursprung sicher zur Übersicht zurückkehren.
- [ ] Navigation verändert weder Git-Ordner noch Schreibziel, Freigaben oder Prüfstatus. Geänderte Fassung und unbekannte Basis nach den bestehenden Regeln von #68 anzeigen.

- [ ] D49 · Der Detailreiter Reviews und das Feature Backlog verwenden dieselbe offene Prüfliste. Ein einzelnes Urteil erscheint in beiden Ansichten und ändert keinen Arbeitsstand.
- [ ] D53 · Aus breitem Fenster mit Chatentwurf in die Prüfung, dann auf 800 und 390 Pixel verkleinern und zurückkehren. Die Prüfliste bleibt frei, die vorherige Zeile hat sichtbaren Fokus. Entwurf per Schalter wieder öffnen. Im breiten Fenster den vorherigen Inhalt wiederherstellen.

## Comments

Welle 3 · [Abstimmung zu PR #68](../specs/m15-reviews.md) · [Prüfplan](../specs/m15-plan.md). Der externe Integrationsstand ist zusätzlich zur Board-Abhängigkeit Voraussetzung. Kein separater Ribbon-Bereich.

17.12.2026 · Im Umsetzungslauf `feature/m15-arbeitsstaende` zurückgestellt: braucht den Prüffluss aus PR #68, der noch offen ist. [Lauf](../specs/m15-lauf.md).

18.12.2026 · Nicht mehr zurückgestellt: PR #68 ist in `main` (6b987b634), `main` ist in `feature/m15-arbeitsstaende` gemergt. Freigegeben im Lauf.

18.12.2026 · Gebaut in Welle 7 (0bcab9529, 3e55f1371, Merge 7754064f8), Prüfung am Ende. D53 nur teilweise: bei 800 px gilt das Fenster als breit, die Größenjourney braucht E2E oder Live-Prüfung; Fokus und Scroll im echten Fenster unbewiesen. Rückkehr nach Entscheidung und Serien in 77. Der Editor importiert ReviewRow direkt (Einstiegsbudget prüfen).
