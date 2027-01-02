# 519: Im Hauptchat schreiben und die Übersicht behalten

**What to build:** Mia zeigt den kompakten Hauptchat und eine gemeinsame Liste eigener und geteilter Sessions mit eindeutigem Schreibziel.

**Type:** task

**Blocked by:** 518

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A3, A7

## Umsetzung

SessionDock.vue, SessionRow.vue und use-drafts.ts wiederverwenden. Vorhandene Anfragen und Schreibrechte gehen vor dem normalen Eingabefeld.

## Abnahmekriterien

- [ ] Der Hauptchat bleibt oben. Die letzten zwei Beiträge und der vollständige Verlauf zeigen dieselben Nachrichten. Nach dem Senden bleibt die Übersicht offen und eine eintreffende Antwort stiehlt keinen Fokus.
  - Prüfung: critical · Komponententest mit fokussiertem Folgeentwurf · studio
- [ ] Eigene und geteilte Gespräche erscheinen je Kennung einmal nach letzter Aktivität. Das erste Profilbild bezeichnet die Koordination. Ein Rücksprung aus der Gruppe stellt Mias Text und Position wieder her.
  - Prüfung: critical · Browserprüfung mit Wechsel zwischen zwei Agenten · studio
- [ ] Bei fehlendem Schreibrecht, geschlossenem Projekt oder unterbrochener Verbindung bleibt der Text am ursprünglichen Ziel. Ein erneuter Versuch erzeugt keine Doppelzustellung.
  - Prüfung: critical · Integrationstest mit Verbindungsabbruch und Rechteentzug · studio

## Comments
