# 07: bash von Minimap, mit Rückfrage je Befehl

**What to build:** Minimap bringt ein eigenes Werkzeug bash mit, das jeden Befehl zeigt, vorher fragt, protokolliert und abbrechen kann.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** task

**Blocked by:** 04, 06

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ohne Abschottung fragt jeder Befehl nach, auch wenn vorher einer erlaubt wurde. Dabei steht in Worten, dass der Befehl nicht begrenzt ist.
  - Prüfung: critical · Test · manual
- [ ] Befehl, Ordner, Dauer und Ergebniswort stehen im Verlauf. Zugangsdaten aus der Umgebung von Minimap bekommt der Befehl nicht.
  - Prüfung: critical · Test · manual
- [ ] Zeit und Ausgabe sind begrenzt. Abbrechen beendet auch Kindprozesse.
  - Prüfung: standard · Test unter Linux, macOS und Windows · manual
- [ ] Unter Windows ist geklärt, welche Shell hinter `bash` steht und was ohne sie geschieht.
  - Prüfung: review · Entscheidung im Ticket · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
