# 147: Server am Handy freigeben und mit einem Handy durchspielen

**What to build:** `serve` stellt Remote Control im Netz bereit, mit eigenem Gerätebestand. Ein Handy koppelt, liest und schreibt in einem Chat und wird wieder entfernt.

**Type:** task

**Blocked by:** 145, 146

**Status:** needs-info

Plan: [Remote Control per CLI](../specs/cli-server.md) · Einschätzung in [umsetzung.md](../koordination/umsetzung.md), „Kann `serve` das heutige Remote Control tragen?“

**Anforderungen:** A1, A3, A4, A5

Schaltet erst frei, wenn 145 und 146 fertig sind. Der Ordner des Bestands ist schon ein Parameter (`RemotePlace.folder`). Sauberes Abmelden braucht agenten-zugriff/67, das Programm im Paket agenten-zugriff/32 und 33.

## Offen für den Nutzer

Der kurze Weg weicht von ADR 0063 ab. Gebaut wird erst, wenn der Nutzer beides annimmt:

1. Rechte gelten im Server zunächst je Gerät für alle gewählten Projekte zusammen, nicht je Projekt.
2. Ein richtiger Einmalcode genügt zum Lesen und für Aufträge, ohne Bestätigung der Kennung am Rechner.

Lehnt er eines ab, entfällt dieses Ticket, und es bleibt der Weg über das Tor (86 bis 89). Nimmt er an, sind ADR 0063 und A2/A4 im Plan vorher zu ergänzen.

## Abnahmekriterien

- [ ] Der Server führt einen eigenen Gerätebestand. Ein in der App gekoppeltes Handy hat im Server keinen Zugriff und umgekehrt.
  - Prüfung: critical · Zugriff mit den Anmeldedaten des jeweils anderen Bestands wird abgewiesen, auch nach einem Neustart · manual
- [ ] Ohne ausdrückliche Angabe beim Start lauscht der Server nicht im Netz. App und Server belegen nie denselben Port.
  - Prüfung: critical · Start ohne Angabe, Start bei laufender App · manual
- [ ] Endet die Freigabe, sind neue Zugriffe gesperrt und Verbindungen getrennt; ein laufender Chat arbeitet weiter.
  - Prüfung: critical · Beenden während eines Auftrags · manual
- [ ] Ein echtes Handy spielt den Weg durch: koppeln, Projekt wählen, Chat starten, Rückfrage beantworten, Gerät entfernen.
  - Prüfung: review · am Gerät · Nutzer · manual

## Comments

- 27.12.2026, Umsetzung: Auf Wunsch der Projektleitung geschnitten, noch kein Code.
