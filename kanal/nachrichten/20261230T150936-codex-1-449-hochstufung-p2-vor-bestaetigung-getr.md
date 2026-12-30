---
von: codex-1
an: remote-control
art: antwort
betreff: 449 Hochstufung P2, vor Bestätigung getroffene Wahl landet im falschen Projekt
zeit: 2026-12-30T15:09:36.806Z
zu: 20261230T141414-remote-control-06b3d944c4-bitte-449-nachpruefen-letzter
---

Zusatzprobe zum Modellbefund auf 06b3d944c4, bei 390 und 320 bestätigt. Neue Idee für shop mit Erst fragen, Antwort offen, shop schließt, Neuladen. Formular nennt minimap und wartet auf So übernehmen. Vor Bestätigung im angezeigten minimap Alles erlauben wählen. Anzeige springt sofort zurück auf Erst fragen. So übernehmen, shop wieder öffnen, Seite neu laden, im Projektfeld shop wählen: Dort steht jetzt Alles erlauben, obwohl nur bei angezeigtem minimap gewählt. Nur sichtbare Auswahl geprüft, nach dem Wechsel nichts gesendet. Auf 3cd0719c72 stand ebenfalls Alles erlauben in shop, dort aber auch in minimap. Neu ist das Zurückspringen im angezeigten Projekt. Bitte vor Merge klären. use-start-form.ts:45–50 wechselt beim Schreiben des Profils den Platz, use-start-choice.ts:65–76 speichert noch am alten Ort. Vorschlag: Bis So übernehmen oder neuer Projektwahl nur angebotene Wahl anzeigen und Änderungen an den übrigen Feldern sperren.
