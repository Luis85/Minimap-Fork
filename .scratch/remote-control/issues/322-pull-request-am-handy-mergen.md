# 322: Pull Request am Handy mergen

**What to build:** Ein fertiger Pull Request lässt sich am Handy mit einer Bestätigung mergen.

**Type:** task

**Blocked by:** 316, 320

**Status:** needs-triage

Meldung: FB-117 · Verwandt: 316 („Fertig zum Übernehmen“), 320, 312 (veralteter lokaler Stand)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Der letzte Schritt braucht keinen Rechner mehr.

## Befund

- Konzept K8, Entscheidung E7: eigenes, späteres Ticket. Es hebt den früheren Beschluss „Kein Merge vom Handy“ (`ausbau.md`, 5) nur für den Merge auf. Freigaben und Kommentare auf GitHub bleiben ausgeschlossen.
- Offen: Ein Entwurf lässt sich auf GitHub nicht mergen. Vorschlag des Konzepts: „Bereit zur Prüfung“ führt zuerst zum Aufheben des Entwurfs.

## Abnahmekriterien

- [ ] Vor dem Bau hat der Nutzer entschieden, wie es bei einem Entwurf weitergeht.
  - Prüfung: critical · Nutzer
- [ ] Der Knopf heißt „Übernehmen“ und steht nur im geöffneten Pull Request und nur bei grüner CI ohne Konflikt. Ist etwas davon unbekannt, fehlt er.
  - Prüfung: critical · Komponententest je Fall
- [ ] Vor dem Merge steht da, was in welchen Branch geht, deutlich, wenn es nicht main ist. Erst die Bestätigung mergt.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Der Rechner prüft Recht des Geräts, Kopf-Commit, CI und Konflikt unmittelbar vorher noch einmal. Hat sich etwas geändert, mergt er nicht und sagt, was.
  - Prüfung: critical · Test am Hauptprozess je Fall
- [ ] Doppeltes Tippen oder ein Abriss der Verbindung mergt höchstens einmal, und der Ausgang ist danach klar.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Kein Agent und kein Autopilot kann diese Bestätigung geben.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Die letzten beiden Kriterien habe ich ergänzt.
- 27.12.2026, Projektleitung: Angenommen, aber später und noch nicht freigegeben. Zuerst entscheidet der Nutzer, wie es bei einem Entwurf weitergeht; ich lege es ihm vor, wenn 320 steht.
- 27.12.2026, Feedback: An das erweiterte Konzept angepasst (FB-118): Der Knopf heißt „Übernehmen“. Die Rückfrage nennt weiter den genauen Ziel-Branch.
