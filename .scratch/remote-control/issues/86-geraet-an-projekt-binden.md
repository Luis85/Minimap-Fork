# 86: Gerätefreigaben je Projekt im Kern führen

**What to build:** Die Erteilung bindet Geräteidentität, Projekt, Betriebsart, Rechte und Fassung an den Gerätebestand von #369.

**Type:** task

**Blocked by:** 84, agenten-zugriff/45, agenten-zugriff/59

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 2, 3, 4

**Anforderungen:** A2, A4

Bestand und Journal aus #369 erweitern. Den Wechsel zwischen Desktop und Server ausdrücklich mit alten Profilen und mit neu gekoppelten Geräten prüfen.

**Zurückgestellt** bis die genannten Vorarbeiten aus [#369](https://github.com/MichaelKayos/Minimap/pull/369) vorliegen. Die Nachprüfung für Geräte am Tor bleibt maßgeblich (Z229/Z230).

## Abnahmekriterien

- [ ] Die effektive Projektmenge ist der Schnitt aus Auswahl, aktueller Erteilung und offenen vertrauenswürdigen Projekten. Pfadtausch, Alias und fremder Worktree erweitern sie nicht.
  - Prüfung: critical · Negativfälle aus 84 werden vor dem Dienstzugriff abgewiesen. · manual
- [ ] Ein altes Desktopgerät erhält keine automatische Serverfreigabe und ein reines Servergerät keine Desktoprechte. Gültige Erteilungen überstehen den Neustart mit gleicher Auswahl.
  - Prüfung: critical · Bestand vor und nach Wechsel des Modus vergleichen, auch mit kleinerer Auswahl. · manual
- [ ] Ein Widerruf wirkt sofort, auch wenn die Ablage scheitert. Fehlender Journalbeleg, abgelaufene Kopplung und widersprüchliche Fassungen sperren den Zugriff.
  - Prüfung: critical · Schreibabbruch und Neustart reaktivieren keine alte Erteilung. · manual

## Comments
