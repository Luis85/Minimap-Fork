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
