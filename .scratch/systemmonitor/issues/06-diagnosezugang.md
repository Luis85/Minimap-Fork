---
stage: build
---

# 06: Strukturierte Diagnose an den Besitzer binden

**What to build:** Den Messzugang der ersten Spur für weitere Kernmodule öffnen. Bestehende Logger und Anfragekennungen mit einer begrenzten, ausschließlich lokalen Sicht verbinden.

**Type:** task

**Plan:** [Diagnostik, Entscheidungen 1–7](../specs/diagnostik.md) · [Schichten](../../../docs/howto/architektur-einstieg.md)

**Blocked by:** 05

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Je Quelle gibt es einen zugewiesenen Zugang mit erlaubten Operationen. Unbekannte Felder und freie Nutzdaten werden vor Übergabe an den Monitor abgewiesen.
  - Prüfung: review · Eine Testquelle kann weder fremde Kennungen setzen noch Prompts, Pfade oder Fehlertexte einschleusen. · manual
- [ ] Ein Trace trägt Vorgänger, Start, Ende und Ausgang. Synchrone und asynchrone Fehler sowie Abbrüche beenden den betroffenen Schritt genau einmal.
  - Prüfung: critical · Zwei gleichzeitige Anfragen haben getrennte Spuren. Ein späterer Hintergrundtakt übernimmt keine alte Anfragekennung. · manual
- [ ] Speicher und Zahl aktiver Quellen sind begrenzt. Überlauf und fehlende Messungen werden explizit ausgewiesen.
  - Prüfung: review · Unter Last wird die älteste Probe verworfen, ohne den Fachaufruf zu blockieren oder denselben Fehler rekursiv zu protokollieren. · manual

## Comments

21.12.2026 · Lokaler Messspeicher in cacfc7210, Abbruch je Fenster in bbfac7d6e und Zuweisung beim Start des Monitors in 9809a849a. Die vier zusätzlichen Fälle zur Abmeldung und der Test mit einem zweiten Plugin schlugen zunächst fehl und bestanden nach der Anpassung. Der allgemeine Verlauf und die Anbindung von Nutzererweiterungen bleiben getrennte Aufgaben. Der Qualitätslauf des ersten Zwischenstands meldete „Unused type exports: Recorder“. Der Typ ist seit 9809a849a intern.

21.12.2026 · Nachprüfung der Lebensdauer. Der Test hält beide Messungen offen und meldet das erste Fenster ab. Die erste Spur muss sofort abgebrochen sein, die zweite weiterlaufen. Späte Ergebnisse dürfen den Abschluss weder ändern noch erneut an das Fenster senden. Die Quelle des Monitors darf nur in seinem eigenen Haupt-Teil geöffnet werden.

21.12.2026 · Manueller Start auf 9567906cf mit der Messspur aus 05. Die Abnahme von 05 bleibt separat. Dieser Schritt betrifft den lokalen Kern. Externe Erweiterungen und Filter in der Oberfläche folgen in 07 und 09.

21.12.2026 · Folgeauftrag. Kein Netzwerkexport und kein Zugriff auf echte Nutzerdaten für die Prüfung.
