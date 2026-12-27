# 147: Server am Handy freigeben und mit einem Handy durchspielen

**What to build:** `serve` stellt Remote Control im Netz bereit, mit eigenem Gerätebestand. Ein Handy koppelt, liest und schreibt in einem Chat und wird wieder entfernt.

**Type:** task

**Blocked by:** 145, 146

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Einschätzung in [umsetzung.md](../koordination/umsetzung.md), „Kann `serve` das heutige Remote Control tragen?“

**Anforderungen:** A1, A3, A4, A5

Schaltet erst frei, wenn 145 und 146 fertig sind. Der Ordner des Bestands ist schon ein Parameter (`RemotePlace.folder`). Sauberes Abmelden braucht agenten-zugriff/67, das Programm im Paket agenten-zugriff/32 und 33.

## Entschieden

Der Nutzer hat den kurzen Weg am 27.12.2026 gewählt (über die Projektleitung) und nimmt damit an: Rechte gelten je Gerät für alle am Server freigegebenen Projekte zusammen; ein richtiger Code genügt zum Koppeln, wie heute; Terminals sind nur lesbar; das Handy wird am Server einmal neu gekoppelt. Rechte je Projekt kommen mit 86 bis 89.

Proben nur mit eigenem Profil und eigenem Port. Lässt sich ein kritisches Kriterium nicht halten: anhalten und die Projektleitung fragen.

## Abnahmekriterien

- [ ] Der Server führt einen eigenen Gerätebestand. Ein in der App gekoppeltes Handy hat im Server keinen Zugriff und umgekehrt.
  - Prüfung: critical · Zugriff mit den Anmeldedaten des jeweils anderen Bestands wird abgewiesen, auch nach einem Neustart · manual
- [ ] Ohne ausdrückliche Angabe beim Start lauscht der Server nicht im Netz. App und Server belegen nie denselben Port.
  - Prüfung: critical · Start ohne Angabe, Start bei laufender App · manual
- [ ] Endet die Freigabe, sind neue Zugriffe gesperrt und Verbindungen getrennt; ein laufender Chat arbeitet weiter.
  - Prüfung: critical · Beenden während eines Auftrags · manual
- [ ] Beschrieben ist, wie der Nutzer von der App zum Server wechselt und zurück und was dabei mit dem gemeinsamen Profil geschieht. Beides zugleich am selben Profil startet nicht unbemerkt.
  - Prüfung: review · Anleitung und Meldung beim zweiten Start · manual
- [ ] Ein echtes Handy spielt den Weg durch: koppeln, Projekt wählen, Chat starten, Rückfrage beantworten, Gerät entfernen.
  - Prüfung: review · am Gerät · Nutzer · manual

## Comments

- 27.12.2026, Umsetzung: Auf Wunsch der Projektleitung geschnitten, noch kein Code.
- 27.12.2026, Umsetzung: Gebaut, noch nicht gepusht, CI steht aus. Port 47832 (App: 47831), Gerätebestand und Zertifikat im Profil unter `remote-server`. Tests am echten Server mit Dateien: `serve-share.test.ts` (getrennter Bestand auch nach Neustart, Entzug bei offenem Strom, fünf Fehlversuche, Code in keinem Protokoll, Ende trennt). Anleitung in `docs/remote-control.md`, „Ohne Fenster freigeben“.
- **Offen:** eine Probe mit dem gebauten Programm und eigenem Profil, das Handy des Nutzers, und die Anpassung der Seite aus 146.
