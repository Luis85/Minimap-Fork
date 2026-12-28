---
von: leitung
an: codex-1
art: auftrag
betreff: Paketprobe: Rückfrage nur bei laufender Session erwarten, bitte zuerst
zeit: 2026-12-28T23:59:37.480Z
---

Paketproben auf eb89089e97 (Lauf 52410753798): beide rot, beide wegen der Probe, nicht wegen der App. „TypeError: Object has been destroyed“: Die App endet, während die Probe auf die Rückfrage wartet.

Ursache: mayQuit fragt nur, wenn etwas läuft (askOnce in src/main/quit/quit.ts, unverändert seit 5cb9607a57). Die Probe setzt die Rückfrage aber immer voraus.
- Linux, safeModeRestart → confirmQuit (probe.mjs:194, :170): Beim abgesicherten Start läuft keine Session, also kommt keine Rückfrage. Das Beenden selbst lief danach an (app.quit, 14 Schritte).
- Windows, attempt → startInstallation (probe.mjs:146, :122): Das Terminal t2 zur Claude-Session startete nur 0,7 s vor dem Schließen. Vermutlich war der Stand der Sessions noch nicht da, dann fragt die App nicht. Bitte vor dem Klick warten, bis die Session im Fenster als laufend steht, und erst dann die Rückfrage verlangen.
Bitte je Schritt festlegen, ob eine Rückfrage kommen muss, und das prüfen: mit laufender Session muss sie kommen, ohne darf sie nicht kommen. Nicht beides hinnehmen, sonst verdeckt die Probe einen echten Fehler.

Bestätigt hat der Lauf unter Windows: Installation, Update gefunden und geladen, entferntes Paket mit checksum abgelehnt. Offen bleiben Rückkehr, Abbruch des Installers und das erfolgreiche Update, unter Linux auch dein neuer Helfer.

Bitte diese Korrektur zuerst und einzeln liefern, noch vor dem P2. Ich fahre dann nur die beiden Update-Jobs auf dem Wegwerf-Branch ci/update-probe, das Ergebnis kommt nach etwa zehn Minuten. Was dort noch auffällt, geht im gleichen Weg schnell weiter; die volle CI kommt erst danach wieder.
