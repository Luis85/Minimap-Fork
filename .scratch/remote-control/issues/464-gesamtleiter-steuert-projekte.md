# 464: Der Gesamtleiter steuert Projekte von der Startseite aus

**What to build:** Über den Gesamtleiter lassen sich Aufträge in jedes freigegebene Projekt geben: Chats starten und ansprechen, Arbeit einplanen, Autopiloten anhalten und Prioritäten zwischen Projekten setzen.

**Type:** task

**Blocked by:** 463

**Status:** needs-triage

Meldung: FB-166 · Verwandt: 463 (Auskunft über alle Projekte), 253 (Agent schreibt einer anderen Session), 450 (sofort in den laufenden Turn), 452, 453 und 456 (Meilensteine, Pläne, Releases), agentenrechte (Rechte je Projekt), laufgrenzen

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „[…] mit dem ich das Gesamte System steuern und überwachen kann.“ (ganzes Zitat in 463)

**Nutzen:** Ein Satz auf der Startseite bringt Arbeit in Gang oder hält sie an, gleich in welchem Projekt.

## Befund

Ein Agent mit Zugriff auf alle Projekte wäre der mächtigste im System. Ein Fehler oder eine eingeschleuste Anweisung träfe jedes Projekt. Die heutigen Grenzen stehen in 463.

## Entscheidung

Der Nutzer am 30.12.2026 (a): Der Gesamtleiter schlägt vor, und der Nutzer bestätigt jede Wirkung, auch mehrere auf einmal. Später lässt sich je Projekt mehr erlauben; das ist ein eigenes Ticket.

## Abnahmekriterien

- [ ] Er kann in freigegebenen Projekten Chats starten, ihnen schreiben und sie anhalten, Tickets, Meilensteine und Pläne ändern und Autopiloten anhalten.
  - Prüfung: critical · Vertragstest je Art · Nutzer
- [ ] Vor jeder Wirkung zeigt eine Karte Projekt, Auftrag und Folgen; erst die Bestätigung führt sie aus. Mehrere Schritte lassen sich zusammen bestätigen, sind aber einzeln zu sehen und abzulehnen.
  - Prüfung: critical · Komponententest, Vertragstest · Nutzer
- [ ] Lesen und Steuern sind je Projekt getrennte Rechte, anfangs aus und jederzeit sofort zu entziehen. Mehr als die Rechte des Projekts bekommt er nie.
  - Prüfung: critical · Vertragstest je Recht
- [ ] Freigaben, die ein Projekt verlangt, beantwortet er nicht selbst; er zeigt sie dem Nutzer.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Mergen, Veröffentlichen, Löschen und das Ändern von Rechten gehören nicht zur ersten Fassung.
  - Prüfung: critical · Vertragstest
- [ ] Alles, was er auslöst, steht mit Auftrag und Ergebnis in einem Verlauf und ist im betroffenen Projekt als von ihm ausgelöst erkennbar.
  - Prüfung: critical · Test am Hauptprozess
- [ ] „Alles anhalten“ stoppt mit einem Tipp, was er gestartet hat, in allen Projekten, auch ohne KI.
  - Prüfung: critical · Test am Hauptprozess · Nutzer
- [ ] Er hält Grenzen für Zahl und Kosten gleichzeitiger Läufe über alle Projekte ein und nennt sie vor dem Start.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Scheitert ein Auftrag in einem Projekt, laufen die anderen weiter, und er berichtet, was fehlt. Ein zweiter Versuch löst nichts doppelt aus.
  - Prüfung: critical · Test am Hauptprozess

## Comments

- 30.12.2026, Feedback: Angelegt.
- 30.12.2026, Projektleitung: Vom Nutzer entschieden („accepted“): Jede Wirkung wird erst bestätigt, später je Projekt mehr. Die Kriterien gelten damit wie geschrieben.
- 30.12.2026, Feedback: Entscheidung a eingetragen.
