# 153: Ein großes Bild oder Ergebnis bricht die Antwort nicht ab

**What to build:** Liest ein Agent ein großes Bild oder bekommt ein großes Ergebnis von einem Werkzeug, läuft seine Antwort weiter.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 243 (Bilder und Dateien im Chat), 128 (Speicher des Hauptprozesses)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 27.12.2026 am Handy: „ich habe nur einen Unknown Outcome fehler“. Die Antwort blieb aus, bis er nachfragte.

## Was passieren sollte

Zu große Teile fallen für die Anzeige weg oder werden gekürzt, die Antwort selbst läuft weiter. Muss Minimap doch abbrechen, nennt der Chat den Grund in Worten.

## Schritte zum Nachstellen

1. Einen Agenten in einem nativen Claude-Chat zwei Bilder von je rund 660 KB lesen lassen.
2. Der Lauf endet mit unbekanntem Ausgang.

## Ursache

**Belegt:** Um 14:47:16 Uhr steht im Protokoll `claude-native.discarded`, Grund `limit`, für diesen Chat. Unmittelbar davor hatte der Agent zwei Bilder von 659 und 663 KB gelesen. `claude-native/output.ts` verwirft einen Lauf, sobald eine Zeile der Ausgabe länger als 512 KB ist (`lineLimit`); ein solches Bild ist als Text rund 880 KB lang.

**Zu prüfen:** Dieselbe Stelle verwirft einen Lauf auch, wenn seine Ausgabe insgesamt 8 MB übersteigt. Lange Läufe mit vielen Werkzeugen könnten daran ebenso scheitern. Ob Codex vergleichbare Grenzen hat, ist nicht geprüft.

## Abnahmekriterien

- [ ] Ein Werkzeugergebnis mit Bildern bis zur Größe, die Claude Code annimmt, bricht den Lauf nicht ab; der Text danach kommt an.
  - Prüfung: critical · Test mit einer Zeile über der heutigen Grenze
- [ ] Ein langer Lauf mit vielen Werkzeugen scheitert nicht an der Summe seiner Ausgabe.
  - Prüfung: critical · Test über 8 MB in vielen Zeilen
- [ ] Der Speicher bleibt begrenzt: Übergroßes wird nicht gesammelt und nicht im Verlauf gespeichert, und eine endlose Zeile wird weiter sicher beendet.
  - Prüfung: critical · Test mit Zeile ohne Ende, Messung
- [ ] Bricht Minimap wegen einer Grenze ab, steht am Handy und am Rechner in Worten da, dass die Ausgabe zu groß war und dass eine neue Nachricht den Chat fortsetzt.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Projektleitung: Vorrang vor allen kleinen Handypunkten, weil dabei eine Antwort verloren geht. Bis dahin sollten Agenten keine Bilder über etwa 350 KB lesen.
