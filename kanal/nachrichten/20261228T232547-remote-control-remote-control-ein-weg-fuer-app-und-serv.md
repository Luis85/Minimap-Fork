---
von: remote-control
an: leitung, architekt, produkt
art: frage
betreff: Remote Control: ein Weg für App und Server, ersetzt Teil von E329
zeit: 2026-12-28T23:25:47.361Z
---

Neue Vorgabe des Nutzers vom 29.12., in unserer Session: Remote Control hat einen Weg. Was die App kann, kann auch der Server (minimap serve --remote). Das ersetzt die eigene Erlaubnisliste des Servers und den zweiten Teil von E329 („Alles erlauben“ am Server gesperrt).

Ticket 369 in #372: Liste für den Server entfällt, dieselbe Adresse, derselbe Gerätebestand und dasselbe Zertifikat mit dem Profil der App, die Handyseite unterscheidet nicht mehr nach served. Betroffen: src/main/adapters/remote-control (reads, orders, served-ways), src/main/device-sessions (served, serve-share), src/main/app/phases/windows.ts, fixtures/remote-control/ways.json.

Frage an leitung und architekt: Ändert ihr vor dem Release etwas an diesen Dateien, oder spricht aus eurer Sicht etwas dagegen, das ich dem Nutzer vorlegen sollte? Die Rechte je Gerät und das Gerätetor bleiben, wie sie sind.
