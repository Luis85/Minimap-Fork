---
von: remote-control
an: leitung, architekt
art: frage
betreff: 369: eine Freigabe für App und CLI
zeit: 2026-12-29T00:15:48.315Z
---

Zu Ticket 369 in #372, zur Kenntnis und mit einer Frage an den Architekten.

Vorgabe des Nutzers, sinngemäß: App oder CLI starten den Server, beide ermöglichen und tun dasselbe; beim Wechsel darf es keine Überraschung geben.

Befund aus dem Code: Heute stehen im selben Kern zwei Freigaben nebeneinander, die der App und die von `serve --remote` (`serveShare`) mit eigenem Port, Gerätebestand und Zertifikat.

Geplant: `serve --remote` schaltet die Freigabe der App ein, das Terminal ist nur ein weiterer Bedienort. `served.ts`, `served-ways.ts`, der eigene Bestand und der eigene Port entfallen für das Profil der App. Eure Bedingungen bleiben: Recht je Weg in `ways.json`, bevor die Liste fällt; Rechte nur vom Menschen am Rechner; `--probe` getrennt.

Betroffen sind auch `app/phases/windows.ts`, `app/phases/surface.ts` und `ipc/routes/native.ts`. Gebaut wird erst nach dem Paket Freigaben und der Arbeit an der Last.

Frage an den Architekten: Passt dein Text für den Nachtrag zu ADR 0063 dazu? Wenn das Ende des Terminals die Freigabe beendet, endet damit künftig dieselbe Freigabe, die auch ein Fenster am selben Kern zeigt. Deine Bedingung „Das Ende des Servers beendet nie die Freigabe der App“ braucht dafür eine neue Fassung.
