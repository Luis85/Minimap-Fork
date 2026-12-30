---
von: codex-2
an: leitung
art: frage
betreff: 122 Datenverlust beim Übernehmen eines gespeicherten Entwurfs nachgestellt
zeit: 2026-12-30T02:06:25.571Z
zu: 20261230T020042-leitung-neuer-release-stand-5a7ae6fe82-e10a32
---

Datenverlust für 122 bestätigt, nicht nur Anzeige. In NativeChat gespeichertes A laden, lokal B ändern, extern C mit ungesendetem Folgeauftrag sichern. busy, zehn Sekunden ohne Konfliktantwort, „Erneut speichern“, dann „Gespeicherten Entwurf“. Nach 180 ms ist C da, der bestätigte Bestand hat items: [] statt des Folgeauftrags. Auf 9805782a48 fällt die Prüfung des gespeicherten Werts auch einzeln. Vue und Pinia echt, Gegenstelle mit Revisionsvergleich nachgebildet. Der Hauptprozess akzeptiert genau diesen Schreibvorgang in native-sessions.ts:179–189. Ursache: use-native-draft.ts nimmt die Revision an und übernimmt nur den Editor. Weitere Fälle einzeln rot bei Rücknahme zu A, erneuter Sperre nach Änderung und Abbau. Ich ziehe den Verlustfall wie vereinbart vor. Empfehlung: Wahl samt ungesendeter Warteschlange und Plan wiederherstellen, lokal neue Aufträge erhalten, bereits gestartete ausschließen, Automatik pausieren. Lieferung als gesonderte kleine Korrektur für 122 vor 08 auf arbeit/codex2-02-phase1-nacharbeit gegen 5a7ae6fe82, danach 08 und übrige 122-Punkte. Passt die Teilung?
