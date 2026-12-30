# 19: Checks, die woanders laufen

**What to build:** Ein Check mit `remote: <Name>` bestätigt, dass es eine Prüfung gibt, die woanders läuft, etwa nur in der CI. Minimap führt ihn nicht aus.

Plan: [Lokale Checks](../spec.md), E15, V10

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

## Hinweise

- `remote` ist die fünfte Möglichkeit neben `run`, `command`, `checks` und `confirm`; genau eine steht in der Datei.
- Das Ergebnis kommt aus den Checks, die der Pull Request schon von GitHub oder Azure DevOps liest (`platformCheckSchema`). Kein eigener Abruf.
- Ohne Pull Request, etwa beim Start von Hand, hat er kein Ergebnis. Zu klären: ob er in einer Gruppe stehen darf; Vorschlag: zunächst nicht.

## Abnahmekriterien

- [ ] Am Pull Request zeigt er das Ergebnis der Plattform für den aktuellen Commit und ist als „läuft woanders“ erkennbar.
  - Prüfung: critical · Unit-Test · manual
- [ ] Meldet die Plattform keinen Check dieses Namens, steht dort „nicht gefunden“. Ein Pflicht-Check sperrt dann den Merge in Minimap.
  - Prüfung: critical · Unit-Test · manual
- [ ] Starten und Freigeben werden nicht angeboten; ein Versuch über die Agenten-API nennt den Grund.
  - Prüfung: standard · Unit-Test · manual

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E11 bis E15). V9 bis V12 am selben Tag angenommen.
