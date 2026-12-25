# 90: Stapel, Anspruch und Fastlane in der Ansicht

**What to build:** Der Reiter „Autopiloten“ zeigt, was der Rechner beansprucht hat, was wartet und was für eine Fastlane ruht.

**Type:** task

**Blocked by:** 86, 88, 89

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [x] Der Clickdummy ist vom Nutzer angenommen.
  - Prüfung: review · Nutzer · manual
- [ ] Der Stapel zeigt je Pull Request Reihenfolge, Stand als Wort und Fastlane.
  - Prüfung: standard · Unit-Test · manual
- [ ] Angehaltene Läufe stehen als „angehalten“ da, mit dem Pull Request, auf den sie warten.
  - Prüfung: standard · Unit-Test · manual
- [ ] Fremde Ansprüche nennen den Rechner und lassen sich nach Rückfrage freigeben.
  - Prüfung: standard · Unit-Test · manual
- [ ] Die Fastlane lässt sich hier aufheben.
  - Prüfung: standard · Unit-Test · manual

## Comments

24.12.2026 · Aus dem Wunsch nach Fastlane, Stapel und mehreren Rechnern.

24.12.2026 · Der Nutzer hat den [Clickdummy](../prototype/autopiloten/README.md) angenommen (Zustände `#stapel` und `#fastlane`). Die Entwürfe `StapelListe.vue` und die Zeile „angehalten“ ziehen nach `src/` um.

25.12.2026 · Umgesetzt auf `pr-333/workflows-84`. Der Stapel steht in der Ansicht „Autopiloten“ (`src/renderer/src/components/pull-requests/PrStack.vue`, Slot `autopilotStack` der Erweiterung Pull Requests). Abweichungen vom Clickdummy: Zeilen anderer Ordner nennen ihn und sind nur zu lesen; Features mit Fastlane stehen mit im Stapel; „Freigeben“ steht nur an beanspruchten Pull Requests; ein beanspruchter ohne Lauf „wartet“ und nennt den letzten. Offen: Titel fehlen bei Pull Requests, die die Liste des Ordners nicht kennt; ein neuer Name des Rechners ändert bestehende Ansprüche nicht. In der echten App mit GitHub und zwei Rechnern ist es noch nicht geprüft.
