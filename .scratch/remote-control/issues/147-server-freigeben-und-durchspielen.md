---
stage: verify
---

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

- [x] Der Server führt einen eigenen Gerätebestand. Ein in der App gekoppeltes Handy hat im Server keinen Zugriff und umgekehrt.
  - Prüfung: critical · Zugriff mit den Anmeldedaten des jeweils anderen Bestands wird abgewiesen, auch nach einem Neustart · manual
- [x] Ohne ausdrückliche Angabe beim Start lauscht der Server nicht im Netz. App und Server belegen nie denselben Port.
  - Prüfung: critical · Start ohne Angabe, Start bei laufender App · manual
- [x] Endet die Freigabe, sind neue Zugriffe gesperrt und Verbindungen getrennt; ein laufender Chat arbeitet weiter.
  - Prüfung: critical · Beenden während eines Auftrags · manual
- [x] Beschrieben ist, wie der Nutzer von der App zum Server wechselt und zurück und was dabei mit dem gemeinsamen Profil geschieht. Beides zugleich am selben Profil startet nicht unbemerkt.
  - Prüfung: review · Anleitung und Meldung beim zweiten Start · manual
- [ ] Ein echtes Handy spielt den Weg durch: koppeln, Projekt wählen, Chat starten, Rückfrage beantworten, Gerät entfernen.
  - Prüfung: review · am Gerät · Nutzer · manual

## Comments

- 27.12.2026, Umsetzung: Auf Wunsch der Projektleitung geschnitten, noch kein Code.
- 27.12.2026, Umsetzung: Gebaut, noch nicht gepusht, CI steht aus. Port 47832 (App: 47831), Gerätebestand und Zertifikat im Profil unter `remote-server`. Tests am echten Server mit Dateien: `serve-share.test.ts` (getrennter Bestand auch nach Neustart, Entzug bei offenem Strom, fünf Fehlversuche, Code in keinem Protokoll, Ende trennt). Anleitung in `docs/remote-control.md`, „Ohne Fenster freigeben“.
- 27.12.2026, Umsetzung: **Probe mit dem gebauten Programm bestanden** (Linux, eigenes HOME und Profil, echtes Terminal, Browser als Handy, nachgestelltes `claude`; die App des Nutzers lief daneben weiter):
  - Nach rund 1,3 Sekunden bereit; Handy mit dem Code gekoppelt; nur die zwei gewählten Projekte zu sehen, ein drittes nicht.
  - Ohne Recht sagt das Handy, was fehlt. Nach `erlaube 1 starten` begann ein Chat im gewählten Projekt und antwortete, auch auf eine zweite Nachricht.
  - Archivieren und Umbenennen: „Am Server geht das nicht vom Handy aus.“
  - Ein zweiter Start im selben Profil endet mit `core-running`. Ohne `--remote` lauscht nichts im Netz.
  - Strg+C beendet einen arbeitenden Chat nicht. Terminal hart beendet: Die Freigabe war sofort zu, der Chat lief zu Ende, und nach dem nächsten Start stand seine Antwort da.
  - Nach dem Neustart war das Gerät noch gekoppelt; `entferne 1` setzte es sofort vor die Tür.
  - Dabei gefunden und behoben: Der Bau des Fensters scheiterte an einem Import (`visibleName`), und „Berichte“ zeigte am Server „Nicht geladen“; jetzt steht es dort nicht.
- 27.12.2026, Umsetzung: **Rückfragen durchgespielt**, gleicher Aufbau:
  - Ohne das Recht zeigt das Handy „Gerät nicht freigeschaltet“ und keinen Knopf. Nach `erlaube 1 antworten` erschien die Freigabe von selbst.
  - Einmal erlaubt: Der Befehl lief. Abgelehnt: Er lief nicht, und der Agent erfuhr es. Eine Frage mit Auswahl kam mit der Antwort beim Agenten an.
  - Offene Rückfrage, dann zweimal Strg+C und neu gestartet: Der Chat steht als unterbrochen da, der Befehl lief nicht, und eine neue Nachricht setzt ihn fort.
  - Gefunden und behoben: Das Handy bot „Für diesen Chat erlauben“ und „Alles erlauben“ an, obwohl der Server beides ablehnt.
  - **Gefunden, nicht behoben:** Schließt man das Terminal hart, während eine Rückfrage offen ist, läuft der Kern ohne Freigabe weiter, längstens bis zur Frist des Auftrags (30 Minuten). Ein neuer Start endet so lange mit `core-running`. Steht in der Anleitung; Vorschlag in `umsetzung.md`.
- 27.12.2026, Umsetzung: Das Letzte ist mit 151 behoben.
- 27.12.2026, Probe des Nutzers am eigenen Handy (über die Projektleitung, Stand `631978c4c0`, 14:15 bis 14:32 Uhr): „beim server hat alles geklappt“. Gekoppelt, Projekt gewählt, Chat begonnen, Rückfrage beantwortet, zweite Nachricht geschickt. Speicher 318 MB, Spitze 576 MB, keine Warnung. „Gerät entfernen“ hat der Nutzer nicht probiert; mit dem Browser als Handy ist es durchgespielt.
- **Offen:** „Gerät entfernen“ am Handy des Nutzers. Nicht geprobt: Windows und macOS, das Programm im Paket.
- 27.12.2026, Umsetzung: CI von `0a5aa98c28` ist grün (Lauf 52122690714, `Entwurf grün`).

## Anleitung für die Probe

Die laufende App bleibt, wie sie ist: Der Server hat dabei ein eigenes Profil und eine eigene Adresse (Port 47832). Die Chats der App stehen dort nicht. Claude und Git sind die echten; was du dort erlaubst, geschieht wirklich.

1. Terminal öffnen: `cd ~/Minimap/.claude/worktrees/feature-remote-control-cli`
2. Server mit deinem Projekt starten: `npm run serve -- --probe --folder ~/Pfad/zum/Projekt --remote --pair`
3. Den QR-Code mit dem Handy öffnen und die Warnung zum Zertifikat bestätigen. Oder die Adresse eintippen und den Code eingeben.
4. Im Terminal `erlaube 1 starten` und `erlaube 1 antworten` eingeben. Danach am Handy das Projekt wählen und einen Chat beginnen.
5. Zum Schluss Strg+C. Arbeitet noch ein Chat, sagt das Terminal es; ein zweites Strg+C beendet ihn trotzdem.
