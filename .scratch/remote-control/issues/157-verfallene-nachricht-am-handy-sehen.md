# 157: Das Handy sagt, wenn eine wartende Nachricht verfallen ist

**What to build:** Wird die Freigabe am Rechner aus- und wieder eingeschaltet, verfällt eine Nachricht in der Warteschlange. Das Handy zeigt das an der Nachricht und bietet ihren Text wieder an.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 64 und 251 (wartende Nachrichten), 293, agenten-zugriff/62

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Gefunden beim Merge von #357 in #372 (Umsetzung): Der Rechner zeigt in den Aktionen des Geräts „Verfallen“, das Handy sagt nichts. Der Nutzer hält die Nachricht für zugestellt.

## Abnahmekriterien

- [ ] Eine verfallene Nachricht bleibt am Handy sichtbar, mit „Nicht zugestellt“ und dem Grund in Alltagsworten, auch wenn die Seite beim Verfallen zu war.
  - Prüfung: critical · Test, der die Freigabe aus- und einschaltet
- [ ] „Erneut senden“ stellt sie genau einmal zu; „Zurücknehmen“ legt den Text ins Eingabefeld, ohne angefangenen Text zu überschreiben.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Von selbst geht sie nicht noch einmal ab.
  - Prüfung: critical · Unit-Test
- [ ] Ein Neustart der App durch ein Update lässt keine wartende Nachricht verfallen; wenn doch, gilt dasselbe wie oben.
  - Prüfung: critical · Test

## Comments

- 27.12.2026, Projektleitung: Freigegeben, nach dem Paket aus 287, 284, 293 und 299, mit 306 und 155.
