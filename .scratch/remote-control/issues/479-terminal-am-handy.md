# 479: Ein Terminal am Handy starten und bedienen

**What to build:** Im Projekt startet „Neues Terminal“ am Handy eine Shell auf dem Rechner und zeigt sie im Vollbild, mit Tastatur und einer Leiste für Sondertasten.

**Type:** task

**Blocked by:** 478

**Status:** needs-triage

Plan: [Gemeinsames Terminal](../specs/gemeinsames-terminal.md) · Entscheidungen 2 bis 4, 6, 7 und 11 bis 14

**Anforderungen:** A1, A3

Vorhanden sind `TerminalScreen.vue`, `TerminalKeys.vue` und `TerminalDock.vue` unter `src/renderer/src/phone/components/sessions/`, gebaut für Terminals von Agenten. Vorlage ist der abgenommene Clickdummy.

## Abnahmekriterien

- [ ] „Neues Terminal“ steht im Projekt; der Ordner ist vorbelegt, ein Worktree wählbar. Ohne „Zusatzrechte“ sagt die Seite, was fehlt.
  - Prüfung: standard · Komponententest, bedient bei 320 und 390 Pixel · manual
- [ ] Getipptes kommt sofort an, auch bei laufender Ausgabe. Die Leiste hat Esc, Tab, Strg und Pfeile; Strg wirkt auf die nächste Taste. Einfügen geht auch mehrzeilig.
  - Prüfung: critical · Test im Browser, am echten Handy mit Bildschirmtastatur · manual
- [ ] Farben und Programme im Vollbild wie `vim` und `htop` sind lesbar und bedienbar. Bestimmt der Rechner die Größe, lässt sich der Ausschnitt zoomen und schieben.
  - Prüfung: critical · Live-Prüfung mit beiden Programmen · manual
- [ ] Laufende Shells stehen in einer Liste mit Projekt und Startzeit. Nach dem Sperren des Handys oder einem Verbindungsabbruch zeigt die Seite wieder den aktuellen Stand; nicht gesendete Eingaben sind als solche erkennbar und gehen erst nach „Senden“ hinaus.
  - Prüfung: critical · Test mit getrennter Verbindung · manual
- [ ] „Zurück“ trennt nur. „Beenden“ ist davon getrennt und fragt nach, wenn ein Programm läuft.
  - Prüfung: standard · Komponententest · manual
- [ ] Texte kommen aus dem Katalog, deutsch und englisch.
  - Prüfung: standard · Texte im Diff · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
- 30.12.2026: [Clickdummy](../prototype/gemeinsames-terminal/README.md) gebaut und vom Nutzer abgenommen. Mit echter Bildschirmtastatur und zwei Fingern hat ihn die Umsetzung nicht geprüft; das gehört zur Prüfung hier.
