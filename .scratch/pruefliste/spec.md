---
title: "Prüfliste"
description: "Eine Liste aller Tickets eines Ordners, die in einer Prüfspalte auf den Menschen warten, über alle Features hinweg, die älteste zuerst."
epic: "pruefen-und-abnehmen"
---

# Prüfliste

Ein Feature des Epics **Prüfen und Abnehmen**; Konzept und Invarianten des Epics stehen in [Verified Delivery](../verified-delivery/spec.md), dort auch Grilling (01) und Clickdummy (02).

Fertige Arbeit wartet heute unbemerkt: Eine Session, deren Ergebnis geprüft werden will, sagt „Bereit“ wie eine, die nur auf die nächste Nachricht wartet (Research GAP-0008), und Tickets in der Prüfspalte sieht man nur Feature für Feature auf dem Board. Mit parallelen Sessions und dem Autopiloten wächst die Zahl der Ergebnisse schneller als die Zeit, sie zu prüfen (UP-0003). Die Prüfliste beantwortet die erste Frage des Prüfflusses: Was wartet auf mich?

Stand: Konzept, kein Grilling. Alles unten ist Vorschlag.

## Lösung (Vorschlag)

1. **Abschnitt „Zu prüfen“ im Feature Backlog** (01). Ganz oben, über den Epics: alle Tickets des Ordners in einer Prüfspalte, die älteste zuerst, je Zeile Feature, Titel, Wartezeit, Kriterien („5 von 6“), Stand der Belege und Änderungen. Ein Klick öffnet die Ticket-Details mit dem Abschnitt „Abnahme“. Leer: „Nichts zu prüfen“, eingeklappt bleibt nur die Überschrift.
2. **Zahl statt Meldung** (02). Der Reiter „Feature Backlog“ der Seitenleiste trägt „n zu prüfen“ als Wort und Zahl. Keine Systemmeldung, kein Ton: ruhig statt aufdringlich. Sessions, deren Ticket in einer Prüfspalte steht, zeigen an Kachel und Kopf den Chip „zur Prüfung“; der Session-Status selbst bleibt bei seinen vier Wörtern (falls 01 nicht anders entscheidet).

## Nicht im ersten Schritt

Prüfliste über mehrere Ordner, Zuweisung an Personen im Team, Fristen, Systemmeldungen.

## Offene Fragen

1. Wartezeit: seit wann steht ein Ticket in der Prüfspalte? Das Ticket kennt keinen Zeitpunkt; Vorschlag: aus dem Dateisystem (letzte Änderung von `stage`) lokal gemerkt, ohne neues Feld im Ticket.
2. Gehört ein Ticket mit Status `ready-for-human` ohne `stage` in die Liste? Vorschlag: ja, wenn sein Status auf eine Prüfspalte zeigt.

## Verwandt

- [Verified Delivery](../verified-delivery/spec.md): Abschnitt „Abnahme“, Abnehmen und Zurückgeben.
- [Workflow-Board](../workflow-board/spec.md): Feature Backlog, Prüfspalten (`reviewColumn` in `src/shared/workflow/board.ts`).
- [Always on Agents](../always-on-agents/spec.md): Der Autopilot endet in der Prüfspalte und füllt damit die Liste.

## Tickets

[issues/](issues/)
