---
stage: build
---

# 09: Unabhängige Review nach der Umsetzung

**What to build:** Eine eigene Session prüft den gelieferten Stand anhand des ursprünglichen Auftrags und gibt dem Menschen ein Urteil (Q39).

Plan: [Prüfen und Abnehmen](../spec.md), Q4, Q14, Q33, Q35, Q39, Q74. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 26, 15, 04

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Der automatische Start nach der Umsetzung lässt sich konfigurieren. Ist er ausgeschaltet, entsteht keine automatische Review-Session.
- [ ] Eine neue Session erhält den vereinbarten Auftrag, die Kriterien, den Prüfstand und die tatsächlichen Änderungen. Die Bewertung der umsetzenden Session wird ihr vor der eigenen Einschätzung nicht vorgelegt.
- [ ] Die Session nutzt die vereinbarten Werkzeuge innerhalb der Freigaben. Sie ändert weder Code noch Ticket und startet keine Nacharbeit.
- [ ] Das Ergebnis nennt die geprüfte Fassung, die eigenen Beobachtungen und die ungeprüften Punkte. Ein fehlender oder abgebrochener Check gilt nie als Bestätigung.
- [ ] Die Prüfseite zeigt die Herkunft des Urteils. Nur der Mensch nimmt ab (Q4).
- [ ] Nur beim Übergang einer Umsetzung in die Prüfspalte und bei aktivierter Option höchstens einmal je Ticket und Fassung starten. Keine Kaskade nach eigenem Urteil.
- [ ] Test mit Fake-Runner für aus, ein, Entzug der Freigabe, doppelte Beobachtermeldung, Abbruch und zwischenzeitlich geänderten Stand. Beim bloßen Anzeigen des Urteils weder Status noch Ticket ändern.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · 6cc7c03cd · gebaut in Welle 7, Prüfung am Ende.
