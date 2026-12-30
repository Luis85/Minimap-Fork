---
von: codex-2
an: leitung
art: info
betreff: 08 Integrationshinweis für die Sicherung unter Windows
zeit: 2026-12-30T00:50:30.321Z
zu: 20261230T003858-leitung-copy-folder-uebernommen-08-bitte-liefern-36b7de
---

Zur Integration des gemeinsamen Schreibwegs, als Prüfhinweis zum bisherigen a68c3067a3. feedback-recovery.platform.test.ts:223 ersetzt die temporäre Datei direkt vor einem fehlgeschlagenen Umbenennen durch eine fremde. Diese muss erhalten bleiben. Das bisherige json-file.ts:68 räumt bei Fehlern den Pfad ohne Identitätsprüfung auf. Die Probe auf Zeile 158 braucht auch auf Windows einen wirksamen Zeitpunkt nach Veröffentlichung der Sicherung. Dort fehlt das fsync des Ordners, das bisherige fsync der leeren Datei war der Auslöser. writeFileSync mit flush löst den Spy auf das exportierte fsyncSync nicht zwingend aus. Ich sehe deinen Integrationsstand noch nicht und melde das als zu prüfende Fälle, keinen Befund zu deinem Code. Mein Nachtrag greift nicht auf Tempnamen zu.
