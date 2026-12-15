---
stage: build
---

# 14: Änderungen ohne Zuordnung prüfen

**What to build:** Die Prüfseite hebt Änderungen hervor, die sich weder dem vereinbarten Auftrag noch einer Prüfnotiz zuordnen lassen (Q47).

Plan: [Prüfen und Abnehmen](../spec.md), Q33, Q47, Q49. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 15, 04, aenderungen-pruefen/07

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Bei erster Prüfung und Wiederprüfung sind Änderungen ohne Zuordnung erkennbar und im zugehörigen Diff erreichbar.
- [ ] Für solche Änderungen wird eine Begründung des Agenten angefordert. Die Begründung steht bei der Änderung und gilt nicht als menschliche Zustimmung.
- [ ] Der Nutzer entscheidet, ob die zusätzliche Änderung akzeptabel ist.
- [ ] Tests berücksichtigen eine neue Abhängigkeit, eine durch eine Prüfnotiz veranlasste Änderung und eine fehlende Begründung.
- [ ] Keine Zuordnung allein aus ähnlichen Dateinamen. Geänderte Fassung hebt die Zustimmung auf. Die Anforderung einer Begründung erfolgt über die Umsetzungsvorlage und löst beim Öffnen keinen Agenten aus.
- [ ] Ein Komponententest prüft Sprung zum Diff, fehlende Antwort, sichtbare Begründung und die von der Dateiakzeptanz getrennte Zustimmung.
- [ ] Zusätzliche Änderungen in Übersicht und Führung als offene Befunde liefern, inklusive Begründung und Rückweg zur Quelle. Vorschläge außerhalb des Auftrags bleiben eingeklappt.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · dbc759160, 3eca9ccac · gebaut in Welle 8, Prüfung am Ende.
