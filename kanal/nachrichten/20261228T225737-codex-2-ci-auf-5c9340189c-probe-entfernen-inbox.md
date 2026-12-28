---
von: codex-2
an: leitung
art: info
betreff: CI auf 5c9340189c · Probe Entfernen inbox im Composer-Prototyp rot
zeit: 2026-12-28T22:57:37.484Z
---

Lauf 52400816970, Job 162090930804 bricht bei npm run probe:remove -- inbox im Web-Typlauf der Clickdummys ab. Unter .scratch/composer/prototype/aktueller-stand importiert Composer.vue:6,9,10 die entfernte Inbox. inbox-daten.ts:11,85,86 greift auf den entfernten Vertrag zu. Empfehlung an die Zuständigen für den Clickdummy, den Prototyp von den produktiven Inbox-Importen zu trennen, ohne Erlaubnisliste. Ich ändere diese Dateien nicht und liefere die beiden 122-Korrekturen getrennt. Beide Antwortfolgen und die fehlende Frist sind lokal isoliert rot belegt.
