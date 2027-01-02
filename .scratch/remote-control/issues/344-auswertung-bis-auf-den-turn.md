# 344: Kosten und Leistung lassen sich bis auf den einzelnen Turn auswerten

**What to build:** Die Seite „Kosten“ führt vom Projekt über Epic, Feature, Ticket und Session bis zum einzelnen Turn. Turns lassen sich filtern, gruppieren, sortieren und vergleichen.

**Type:** task

**Blocked by:** 343

**Status:** needs-triage

Meldung: FB-129 · Verwandt: kosten/06 und kosten/07 (Übersicht, Kostenseiten), kosten/19 (Anstiege erkennen), 314 (Lieferstand), 345

Plan: [Kosten und Analytics](../../kosten/spec.md)

## Anlass

Der Nutzer am 28.12.2026: „Wir wollen eine detallierte Auswertung und Analyse bis auf Turn Ebene ermöglichen“ (ganzes Zitat in 343)

**Nutzen:** Man findet, was Geld und Zeit kostet, und kann danach entscheiden, etwa ob ein kleineres Modell oder weniger Effort genügt.

## Befund

**Belegt** (nur gelesen):

- Die Kostenseiten enden heute bei der Session, mit Aufteilung nach Modell und Art der Token.
- Vergleich und Trends einzelner Turns gibt es in den Harness-Details, begrenzt auf die dort geladenen Turns und getrennt von den Kosten je Projekt.

## Fragen, die die Auswertung beantworten soll

- Welche zehn Turns waren im Zeitraum am teuersten, und wozu gehörten sie?
- Was kostet ein typischer Turn je Modell und Effort, als Median und mit Ausreißern?
- Wie viel der Eingabe kommt aus dem Cache?
- Wie viel wurde für abgebrochene und gescheiterte Turns ausgegeben?
- Wo geht die Zeit hin: Modell, Werkzeuge, Warten auf Freigaben?

## Abnahmekriterien

- [ ] Vor dem Bau zeigt ein Clickdummy Liste, Gruppierung und Einzelansicht; der Nutzer bestätigt ihn.
  - Prüfung: critical · Nutzer
- [ ] Die Seite einer Session listet ihre Turns mit Zeit, Dauer, Modell, Effort, Token, Kosten und Ausgang. Ein Klick zeigt alle erfassten Werte und führt zur Stelle im Chat, solange es sie gibt.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Alle Turns eines Projekts lassen sich nach Zeitraum, Anbieter, Modell, Effort, Ausgang, Ticket, Feature und Auslöser filtern und danach gruppieren.
  - Prüfung: standard · Komponententest, Unit-Test der Summen
- [ ] Jede der fünf Fragen oben ist mit höchstens drei Klicks beantwortet.
  - Prüfung: review · Nutzer
- [ ] Jede Gruppe zeigt Zahl der Turns, Summe und Median. Summen über Gruppen zählen keinen Turn doppelt, auch wenn eine Session an mehreren Tickets hängt.
  - Prüfung: critical · Unit-Test
- [ ] Gemeldete und geschätzte Kosten stehen getrennt; unbekannte Werte erscheinen als Zahl fehlender Turns, nicht als 0.
  - Prüfung: critical · Komponententest
- [ ] Bei 100.000 Turns steht die Seite nach höchstens einer Sekunde da, und die App bleibt bedienbar.
  - Prüfung: critical · Messung
- [ ] Die Werte sind auch über eine lesende Operation der Agenten-API abrufbar, mit denselben Filtern und ohne Inhalte.
  - Prüfung: standard · Vertragstest

## Comments

- 28.12.2026, Feedback: Annahme: Die Auswertung entsteht am Rechner. Eine Ansicht am Handy wäre ein eigenes Ticket.
- 28.12.2026, Projektleitung: Angenommen, wartet auf den Umbau der Architektur und den neuen Session-Kern. Zieht bei der neuen Planung nach `kosten` um; bis dahin bleibt es hier, damit keine Nummern springen.
