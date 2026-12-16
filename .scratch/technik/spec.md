---
title: "Technik"
description: "Architektur, Tests, CI, Paket und Robustheit des Hauptprozesses: was den Rest trägt."
sessions: ["9e1d43f7-c6ce-42e6-8b0c-8712178a782b"]
---

# Technik

Der Bereich sammelt die Tickets mehrerer früherer Features. Jedes Ticket nennt unter **Früher:** seine alte Nummer.

## Spezifikationen

- [Architektur](specs/architektur.md) (früher `architektur`): Die Architektur ordnet den Code von Minimap in klare Grenzen, einen Vertrag zwischen Oberfläche und Hauptprozess, Ports mit Adaptern und Tests.
- [Feinschliff: vom funktionierenden Stand zum fertigen Produkt](specs/feinschliff.md) (früher `feinschliff`): Der Feinschliff räumt Minimap vom funktionierenden Stand zum fertigen Produkt auf: Start, Kacheln, Fehler und Beenden fühlen sich in jedem Zustand fertig an.
- [Nachlauf: was die Abschluss-Review des Feinschliffs fand](specs/nachlauf.md) (früher `nachlauf`): Der Nachlauf sammelt die kleinen Restbefunde der Abschluss-Review des Feinschliffs: kleine Fehler, Härtung und offene macOS-Fragen.
- [Tauri-Bereitschaft](specs/tauri-readiness.md): Umbauten in der Electron-App, damit ein späterer Wechsel zu Rust und Tauri ein Tausch des Backends ist und kein Neuschreiben.
- [Fundament](specs/fundament.md): Was der Review vom 8. Dezember 2026 fand: Fehler beheben, Leitplanken schließen, Nähte vollenden, Zusammenbau und Oberfläche ordnen.
- [Politur](specs/politur.md): Was der zweite Review vom 9. Dezember 2026 fand: die Prüfschleife sichern, Restfehler beheben, Nähte vollenden und den Aufwand für eine gewöhnliche Änderung senken.
- [Kern und Client](specs/kern-und-client.md): Der Vertrag geht über jede Verbindung, nicht nur über ein Fenster; zuerst für den Erweiterungs-Host, der Kern bleibt im Hauptprozess (ADR 0024, entschieden am 15. Dezember 2026).
- [12-Factor](specs/twelve-factor.md): Was die Twelve-Factor App für Minimap bedeutet; umgesetzt werden Konfiguration, Wegwerfbarkeit, Parität und Logs (Tickets 244 bis 247).
- [E2E-Suite nach Jobs](specs/e2e-journeys.md): Die E2E-Suite wird von Einzelfällen auf Journeys nach Jobs umgebaut, mit Gerüst, Pilot, elf Jobs, Eigenschaften und Abschluss (technik/205 bis 219).

Dazu:

- [architektur-d0-diagnose-prompt.md](specs/architektur-d0-diagnose-prompt.md) (früher `architektur/d0-diagnose-prompt.md`)
- [feinschliff-abschluss.md](specs/feinschliff-abschluss.md) (früher `feinschliff/abschluss.md`)
- [feinschliff-pr7-beschreibung.md](specs/feinschliff-pr7-beschreibung.md) (früher `feinschliff/pr7-beschreibung.md`)
- [feinschliff-review.md](specs/feinschliff-review.md) (früher `feinschliff/review.md`)

Tickets aus Features, deren Spezifikation in einem anderen Bereich liegt:

- `session-app` ([Spezifikation](../sessions/specs/session-app.md)): 01, 02, 03, 04, 05
