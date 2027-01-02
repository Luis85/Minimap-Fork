# 292: Ein Bildschirmfoto über das Plus direkt an die Nachricht hängen

**What to build:** Das Menü am Plus bekommt „Bildschirmfoto“. Ein Tipp hängt ein Bild dessen, was man sieht, an die Nachricht, ohne Umweg über Fotos oder Zwischenablage.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-100 · Verwandt: 51 (Bilder vom Handy), 227 (Bilder im Verlauf), 243 (Menü am Plus), 291 (Ansicht anhängen), agenten-zugriff/09 und 11 (Blick am Rechner)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „Ich möchte auch einen screenshot machen und direkt an die message anhängen können über das plus button“

**Nutzen:** Einen Darstellungsfehler zu melden kostet zwei Tipps. Heute sind es Tastenkombination, Fotos-App oder Zwischenablage und Auswahl.

## Befund

- Bilder anhängen geht schon, über „Einfügen“ und „Foto oder Datei“ (243). Es fehlt nur das Aufnehmen.
- Am Rechner gibt es den Knopf „Bild“ (`NativeGlanceButton.vue`); er nimmt das Fenster der App auf. Auf der Handyseite gibt es dazu nichts.
- Der Weg eines Browsers für echte Bildschirmaufnahmen (`getDisplayMedia`) fehlte in Safari auf dem iPhone bisher. **Vermutet:** Das gilt auch in iOS 27 und für die App vom Homescreen; am Gerät nicht geprüft.
- Ohne ihn bleibt, dass die Seite sich selbst nachzeichnet. Ein solches Bild ist kein echtes Foto: Statusleiste, Tastatur und die Unschärfe von iOS fehlen, und manche Fehler der Darstellung sind darauf nicht zu sehen. Gerade die hat der Nutzer bisher oft gemeldet.

## Abnahmekriterien

- [ ] **Zuerst eine Probe am iPhone**, bevor gebaut wird, vom Homescreen: Gibt es `getDisplayMedia`? Gelingt ein nachgezeichnetes Bild der Seite, wie nah kommt es dem echten Bildschirmfoto, wie lange dauert es? Das Ergebnis steht in den Comments, und der Nutzer sieht beide Bilder nebeneinander.
  - Prüfung: review · am iPhone · Nutzer
- [ ] „Bildschirmfoto“ im Menü am Plus hängt das Bild der Seite an, wie sie vor dem Öffnen des Menüs aussah: ohne Menü, mit der sichtbaren Stelle. Bei einem offenen Blatt ist das Blatt darauf.
  - Prüfung: standard · Test im Browser, dazu am iPhone · Nutzer
- [ ] Das Bild steht vor dem Senden als Vorschau am Feld, lässt sich groß ansehen und entfernen. Nichts geht ohne „Senden“ hinaus.
  - Prüfung: critical · Komponententest
- [ ] Ist das Bild nur nachgezeichnet, sagt die Vorschau das kurz. Fehlt ein Teil, etwa ein eingebetteter Bericht, ist die Stelle erkennbar leer.
  - Prüfung: standard · Komponententest
- [ ] Zugangsdaten und Kopplungscodes sind auf dem Bild nicht zu sehen.
  - Prüfung: critical · Test im Browser auf jeder Seite, die so etwas zeigt
- [ ] Es entsteht am Gerät, ohne fremden Dienst, und die Schutzregeln der Seite (CSP) werden dafür nicht gelockert.
  - Prüfung: critical · Durchsicht und vorhandene Tests
- [ ] Größe, Zahl und Art der Bilder folgen den vorhandenen Grenzen. Kann das Modell keine Bilder, nennt das Menü den Grund.
  - Prüfung: standard · Komponententest
- [ ] Taugt keiner der Wege, entfällt der Eintrag. Dann führt „Einfügen“ ein kopiertes Bildschirmfoto mit möglichst wenigen Tipps ans Ziel, und dieses Ticket hält das Ergebnis fest.
  - Prüfung: review · am iPhone · Nutzer

## Comments

- 27.12.2026, Feedback: Annahme: Gemeint ist ein Bild vom Handy, nicht vom Fenster am Rechner. Der Nutzer ist gefragt; das Fenster am Rechner aufzunehmen wäre leichter, weil es den Weg dort schon gibt.
- 27.12.2026, Feedback: Mit 291 zusammen ergibt es am meisten: Das Bild zeigt, was falsch aussieht, die Ansicht sagt, wo es ist.
- 27.12.2026, Projektleitung: Freigegeben, nach 291. Die Probe am iPhone kommt zuerst, zusammen mit denen aus 276 und 281 auf einer Seite; die Umsetzung meldet sie in `umsetzung.md`, ich zeige sie dem Nutzer.
