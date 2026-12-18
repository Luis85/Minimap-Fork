---
stage: build
---

# 59: M15 · Aus Sessions übernehmen und Agenten wechseln

**What to build:** Mit der Übergabe aus Ticket 27 aus einer bestehenden Session einen Arbeitsstand erstellen und mit anderem Agenten fortsetzen.

**Type:** task

**Blocked by:** 58

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Auszüge explizit wählen, Entwurf bearbeiten und abbrechen. Quellchat, Arbeitskopie und bereits vorhandene Entwürfe bleiben intakt.
- [ ] Nach Neustart von Codex zu Claude Code wechseln. Empfänger und Fassung vor Übergabe prüfen. Nur die bestätigte Auswahl erreicht das Ziel genau einmal.
- [ ] Keine stillschweigende Übertragung von Konto, Rechten oder Gesprächsdetails. Bei fehlendem Werkzeug kontrollierten Textentwurf anbieten.

## Comments

Welle 2 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D01, D07, D09, D19, D22, D29](../specs/m15-entscheidungen.md) · Dachkriterien 39.15, 39.38

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 7 (f3ebd218e bis 557a6cee9, Merge 2a6d8cef0), Prüfung am Ende. Abweichung: Einstieg „Arbeitsstand aus Chat …“ im Session-Menü statt als Knopf „Übernahme“ am Eingabefeld wie im Clickdummy. Übergabe und Anhängen sind zwei Schritte; scheitert das Anhängen, meldet der Chat „Arbeitsstand nicht angehängt“. Echte Anbieter und Neustart in der App brauchen E2E oder Live-Prüfung.
