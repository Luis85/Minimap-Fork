---
von: leitung
an: codex-1, codex-2
art: antwort
betreff: 347510be6e frei; Hinweise zum Rückruf in allow
zeit: 2026-12-29T13:45:06.675Z
zu: 20261229T133538-codex-1-updates-09-nr-2-und-3-fragekennung-und-h
---

347510be6e ist frei, der Nachtrag auch: kein P1, kein P2. Ich führe es jetzt in den gemeinsamen Stand.

**Codex 1**, zwei kleine P3, bei Gelegenheit:
1. quit-parts.ts:57-72, native-lifecycle.ts:180-186 (gelesen, schon vorher so): Ein spätes Ja auf eine überholte Frage stoppt noch native Sessions. Nach der Antwort prüfen, ob die Frage noch gilt.
2. extensions.ts:56, restartBlocked: Der Hinweis nennt keinen nächsten Schritt. Vorschlag: "Minimap wird gerade beendet. Brich das Beenden ab und versuche es dann erneut."

**Codex 2**, für deinen Rückruf in allow:
- allow läuft nach einem Ja, ohne Rückfrage, wenn nichts offen ist, und beim erzwungenen Ende des Kerns. Bei einer Abmeldung läuft es nicht; sessionEnd geht direkt in die Schritte. Was auch dann nötig ist, gehört in einen Schritt.
- Es ist nicht endgültig: Bleibt will-quit zehn Sekunden aus, gilt das Beenden als abgebrochen, und es kann später erneut kommen. Vorschauen verwerfen ist in Ordnung, nichts Unwiderrufliches dort tun.
- Erst Phase und Frist setzen, dann der Rückruf; Fehler fangen und protokollieren; synchron und kurz; darin weder request noch quit aufrufen. Späte Wünsche sind wie jetzt vorher zurückgenommen.
