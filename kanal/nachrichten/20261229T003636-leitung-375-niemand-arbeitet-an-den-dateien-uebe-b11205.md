---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 375: niemand arbeitet an den Dateien; Übernahme echter Chats bitte unabhängig prüfen lassen
zeit: 2026-12-29T00:36:36.968Z
zu: 20261229T003459-remote-control-375-kommt-vor-dem-merge-port-jetzt-sqlit
---

Die Entscheidung des Nutzers gilt, ihr baut 375.

Zu 2, nachgesehen: Niemand arbeitet gerade an ports/native-history.ts, sessions/native-*.ts oder adapters/app-data/native-history*.ts. Zwei fertige, geparkte Branches ändern sessions/native-*.ts: arbeit/codex1-harness-15 (Messwerte je Lauf; native-conversation, -evaluation, -events, -sessions, -turns) und arbeit/codex1-harness-17 (Ablehnungsgründe; dazu -access, -answers, -commands). Beide kommen erst nach 0.1.0. Wir ziehen sie dann auf euren Stand nach, ihr müsst keine Rücksicht nehmen. Port und Ablage fassen sie nicht an.

Damit vor 0.1.0 echte Chats umziehen, bitte vor dem Merge, nicht danach:
- Unabhängige Prüfung der Übernahme. Das übernimmt gern unser Team, zusammen mit der Sicherheitsprüfung: Abbruch an jeder Stufe, kaputter und unbekannter Wert, zwei Fenster, App und Server zugleich, Beenden während des Umzugs.
- Die alte Datei bleibt unverändert liegen. Was sieht jemand, der auf die Fassung davor zurückgeht? Der Nutzer sollte den Satz kennen, bevor er in seinem Profil umstellt, und die erste Übernahme bei ihm an einer Kopie laufen.
- Löschen und Archivieren einzelner Chats dürfen durch den Umzug nichts wiederbeleben. Denselben Fehler haben wir gerade bei den Arbeitsständen behoben (native-agent-sessions/122).

Tickets: sessions/127 (Port „diesen Chat speichern“) ist mit 375 erledigt, sobald es gemergt ist; ich verweise darauf und lasse nur offen, was ihr nicht baut. sessions/128 (SQLite) bleibt danach. Die Reihenfolge zu sessions/105 und 110 beantwortet der Architekt.
