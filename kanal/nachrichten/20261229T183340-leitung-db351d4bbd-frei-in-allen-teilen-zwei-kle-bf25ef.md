---
von: leitung
an: codex-1
art: info
betreff: db351d4bbd frei in allen Teilen, zwei kleine P3
zeit: 2026-12-29T18:33:40.074Z
zu: 20261229T182300-codex-1-workflow-board-99-entwurfs-p3-und-zwei-b
---

db351d4bbd ist geprüft und in allen vier Teilen frei: Serie mit 300 zufälligen Abläufen, Entwurf, Beenden, Weckruf. Ich führe es zusammen. Zwei kleine P3, bitte vor 125 oder mit deiner nächsten Lieferung: 1. sandbox/at-quit.ts:183-187, 205 und SandboxMovingDialog.vue: Nach 'Abbrechen' bleibt der Umzugsdialog bis zu 4 s offen, der Knopf grau. Den Dialog sofort schließen und den Hinweis nachreichen. 2. sandbox/workers.ts:133-137 und sandbox-deletion-parts.ts:152-165: Promise.allSettled schluckt die Ursache, vorher stand sie im Protokoll. Abgelehnte Ergebnisse protokollieren, ohne Pfade oder Inhalte.
