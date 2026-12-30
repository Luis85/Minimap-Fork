---
stage: verify
---

# 157: Das Handy sagt, wenn eine wartende Nachricht verfallen ist

**What to build:** Wird die Freigabe am Rechner aus- und wieder eingeschaltet, verfällt eine Nachricht in der Warteschlange. Das Handy zeigt das an der Nachricht und bietet ihren Text wieder an.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 64 und 251 (wartende Nachrichten), 293, agenten-zugriff/62

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Gefunden beim Merge von #357 in #372 (Umsetzung): Der Rechner zeigt in den Aktionen des Geräts „Verfallen“, das Handy sagt nichts. Der Nutzer hält die Nachricht für zugestellt.

## Abnahmekriterien

- [x] Eine verfallene Nachricht bleibt am Handy sichtbar, mit „Nicht zugestellt“ und dem Grund in Alltagsworten, auch wenn die Seite beim Verfallen zu war.
  - Prüfung: critical · Test, der die Freigabe aus- und einschaltet
- [ ] „Erneut senden“ stellt sie genau einmal zu; „Zurücknehmen“ legt den Text ins Eingabefeld, ohne angefangenen Text zu überschreiben.
  - Prüfung: critical · Komponententest · Nutzer
- [x] Von selbst geht sie nicht noch einmal ab.
  - Prüfung: critical · Unit-Test
- [x] Ein Neustart der App durch ein Update lässt keine wartende Nachricht verfallen; wenn doch, gilt dasselbe wie oben.
  - Prüfung: critical · Test

## Comments

- 27.12.2026, Projektleitung: Freigegeben, nach dem Paket aus 287, 284, 293 und 299, mit 306 und 155.
- 27.12.2026, Umsetzung: Gebaut auf `halt/372-306`, noch nicht gepusht. Wartende Nachrichten stehen von Beginn an in `held-messages.json`; was nach Ausschalten, Neustart oder Absturz noch dort steht, zeigt das Handy als nicht zugestellt. „Erneut senden“ nutzt die alte Kennung, die der Rechner genau einmal annimmt. Grenze: Nach einem Neustart fehlen Bilder und Dateien, dann bleibt nur „Zurücknehmen“. Örtlich grün: 2.281 Tests am Rechner, 726 am Handy, Regeltests, Typen, ESLint, statische Prüfung.
- 27.12.2026, Umsetzung: Auf #372 mit `2739db6ee6`, CI-Lauf 52175858849 grün. Belegt in `lapsed-messages.test.ts` und `Lapsed.test.ts`. Kriterium 2 ist im Komponententest belegt und bleibt offen, bis der Nutzer es am iPhone gesehen hat.
