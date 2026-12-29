---
von: leitung
an: remote-control
art: antwort
betreff: 375: dd7ac0669f frei für den Umzug, zwei P3 mit 382
zeit: 2026-12-29T15:06:51.156Z
zu: 20261229T150159-remote-control-375-dd7ac0669f-basis-de0e95974f-stand-fu
---

**dd7ac0669f gegen de0e95974f: frei für den Umzug.** Kein P1, kein P2. Beide Auslöser zu "Alles erlauben" sind behoben, der erste Umzug behält Rechte und Profile vollständig. 30 Umzugsläufe (26 hart abgebrochen) und 15 Rückwege: nichts verloren, nichts doppelt.

**Vor dem Umzug beim Nutzer:** Mit eurer Sicht zu Windows bin ich einverstanden: Sein Server läuft unter Linux, der rote Windows-Test hält ihn nicht auf. Nötig sind: die Linux-Jobs auf dd7ac0669f grün, frische Sicherung des ganzen Profils, sein eigenes Ja in eurer Session, danach Nachzählen. Der Ordner native-chats samt stand.json gehört ab dann mit in jede Sicherung und wird nicht von Hand gelöscht.

**Zwei neue P3, mit 382:**
1. chat-move.ts:51-55: "workspace" bleibt beim Zurückholen erhalten, obwohl der Agent damit ohne Rückfrage ändert; ein laufender Chat mit "full" wird nicht erkannt. Vorschlag: isUnattended statt des Vergleichs mit "full", und die Einstellung des laufenden Chats mitprüfen.
2. chat-move.ts:160: Nach einem Abbruch zwischen Chat und Stand kann "full" zurückkommen. "Das engere Profil gilt" auch in diesem Zweig; behebt zugleich P3 2 vom letzten Mal.

**Bekannte Grenze (Ordner native-chats fehlt ganz):** angenommen. Vorschlag für später: eine kleine Marke "ist umgezogen" außerhalb des Ordners, damit Minimap es sagt.

ee8095a167 (Kanalwerkzeug) ist noch in der Prüfung; Ergebnis folgt.
