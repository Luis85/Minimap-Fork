# 01: Clickdummy Startseite und Beenden mit Sandbox-Projekten

**What to build:** Ein Clickdummy aus den echten Komponenten zeigt den Knopf „Sandbox-Projekt“, Sandbox-Karten in „Zuletzt geöffnet“, verwaiste Sandboxes nach einem Absturz und die Rückfrage beim Beenden.

**Type:** prototype

**Status:** ready-for-human — wartet auf die Durchsicht des Nutzers

## Abnahmekriterien

- [x] Clickdummy unter `prototype/start-und-beenden/` mit den Zuständen `start`, `leer`, `verwaist`, `loeschen`, `beenden` und den Randfällen `aussen`, `lange-namen`
  - Prüfung: standard · jeder Zustand lässt sich im Panel wählen und zeigt, was die Spec (Entscheidungen 8, 11, 14, 15) beschreibt · manual
  - Beleg: manuell · Zustände `start`, `verwaist`, `loeschen`, `beenden` im eingebauten Browser angesehen (Clickdummy-Build)
- [ ] Der Nutzer hat den Clickdummy durchgesehen; Änderungen stehen als Entscheidungen in `specs/sandbox-projekt.md`
  - Prüfung: critical · Rückmeldung des Nutzers liegt vor · manual

## Comments

- Clickdummy: [prototype/start-und-beenden/README.md](../prototype/start-und-beenden/README.md)
