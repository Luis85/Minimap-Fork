---
stage: verify
---

# 283: Knöpfe im Eingabefeld sind Symbole und zeigen ihr Wort nur, wenn sie aktiv sind

**What to build:** Alle Knöpfe im Eingabefeld stehen als Symbole da. Ein Wort steht nur an dem, was gerade aktiv ist. Das gilt für jedes Eingabefeld der Handyseite.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-091 · Verwandt: 134, 231 (Gestaltung des Felds), 267, 268 (Agentenwahl), 269 (Session wählen), 270, 277, 284 (Ort entfällt)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer zum Eingabefeld außerhalb eines Chats: „der sessionlose composer wirkt völlig überladen. Alle buttons müssen zu icon buttons werden und zeigen ihr label nur wenn aktiv. […] Die icon label regel gilt für alle buttons im composer“

**Nutzen:** Das meistbenutzte Element der Seite ist ruhig, und was vom Üblichen abweicht, fällt auf.

## Befund

- Beim Schreiben stehen außerhalb eines Chats bis zu sechs Auswahlen mit Wort: über dem Text Ziel, Projekt und Ordner, darunter Berechtigung, Modell und Aufwand. Dazu kommen Plus und „Senden“.
- `ComposerChoice.vue` zeigt immer Wort und Symbol. Nur die Berechtigung verliert ihr Wort, und nur unter 380 px Breite (`compact`).
- `EffortOption.vue` hat gar kein Symbol, nur ein Wort. Dafür braucht es eines.
- Im Chat gilt dieselbe Leiste, dort mit „PR erstellen“ als Symbol mit Zahl (277). `ComposerChoice` dient auch den Einstellungen (`field`); dort bleiben die Wörter.
- 231 verlangt, dass die Berechtigung beim Schreiben sichtbar bleibt.

## Vorschlag

„Aktiv“ heißt: Der Nutzer hat hier etwas anderes gewählt als seine Vorgabe. Beispiele: eine verknüpfte Session zeigt ihren Namen, ein anderes Modell als üblich seinen. Alles Übliche ist nur Symbol.

## Abnahmekriterien

- [ ] Vor dem Bau sieht der Nutzer am Handy einen Entwurf: neuer Chat mit lauter Vorgaben, mit einer abweichenden Wahl und mit mehreren, dazu das Feld im Chat.
  - Prüfung: review · Clickdummy · Nutzer
- [x] Gelten überall die Vorgaben, steht im Eingabefeld außer dem Platzhalter kein Wort, weder im neuen Chat noch in einem laufenden.
  - Prüfung: standard · Komponententest je Eingabefeld · Nutzer
- [x] Was aktiv ist, zeigt Symbol und Wort und ist auch ohne Farbe zu unterscheiden. Zurück auf der Vorgabe verschwindet das Wort wieder.
  - Prüfung: standard · Komponententest je Auswahl · Nutzer
- [x] „Alles erlauben“ ist immer am Feld zu erkennen, auch wenn es die Vorgabe ist: eigenes, auffälliges Symbol. Jede Berechtigung hat ihr eigenes.
  - Prüfung: critical · Komponententest je Berechtigung · Nutzer
- [x] Ein Tipp öffnet die Auswahl wie bisher, und sie nennt überall den gewählten Wert als Wort. Vorleser hören Namen und Wert auch ohne sichtbares Wort.
  - Prüfung: standard · Komponententest, dazu VoiceOver · manual
- [x] Symbole sind gleich groß und mittig, Ziele messen mindestens 44 px und überlappen nicht, bei 320 und 390 px. Lange Wörter werden gekürzt und schieben keinen Knopf hinaus.
  - Prüfung: critical · Test im Browser, der misst
- [x] Erscheint oder verschwindet ein Wort, ändert sich die Höhe des Felds nicht, und „Senden“ bleibt an seiner Stelle.
  - Prüfung: standard · Test im Browser
- [ ] Die Auswahlen in den Einstellungen behalten ihre Wörter.
  - Prüfung: standard · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Was „aktiv“ heißt, ist eine Annahme; der Nutzer ist gefragt. Die Alternative: Das Wort steht nur da, solange die Auswahl offen ist.
- 27.12.2026, Feedback: Ausgenommen sind Knöpfe, die eine Aktion benennen müssen, etwa „Abzweigen“ statt „Senden“: Dort ist das Wort der aktive Zustand.
- 27.12.2026, Projektleitung: Angenommen. Den Entwurf mache ich selbst und zeige darin beide Lesarten von „aktiv“; Freigabe nach der Wahl des Nutzers.
- 27.12.2026, Projektleitung: Der Entwurf liegt unter `prototype/eingabefeld-symbole/index.html` und dem Nutzer vor. Ergebnis der Messung bei 390 und 320 px: Mehrere Wörter nebeneinander passen nicht. In Fassung a steht ein Wort darum nur, wenn es ganz passt, Berechtigung zuerst; sonst bleibt das hervorgehobene Symbol.
- 27.12.2026, Entscheidung des Nutzers: **Fassung a.** Ein Wort steht nur an dem, was von der Vorgabe abweicht. Passt es nicht ganz, bleibt das hervorgehobene Symbol. Freigegeben, direkt nach 284.
- 28.12.2026, Umsetzung: Gebaut nach Fassung a, Bild `bilder/283-eingabefeld-symbole.png`. Alle Auswahlen stehen unter dem Text, auch der Weg zu einer laufenden Session und in der Inbox Projekt und Empfänger. „Vorgabe“ ist, was dieses Gerät eingestellt hat; ein anderes Modell bringt seinen üblichen Aufwand ohne Wort mit. Gemessen im Browser bei 390 und 320 px: alle Ziele ab 44 px, nichts überlappt, Höhe und „Senden“ bleiben gleich. Bei 390 px steht bei mehreren Abweichungen „Alles erlauben“ als Wort, bei 320 px im neuen Chat gar keines; dort bleibt das hervorgehobene Zeichen. In Ruhe zeigt das Feld wie bisher keine Auswahl; im Chat steht „Alles erlauben“ dann im Kopf. Beim Schreiben einer neuen Idee stehen Projekt und Ordner weiter über dem Text, weil unten sonst bei 320 px der Platz fehlt. **Probe zu 288:** Welche Auswahl wo steht, war nur in der Tabelle zu ändern. Das Aussehen und die Abweichung brauchten Änderungen an den Auswahlen selbst, der Mindmap-Knopf einen neuen Platz im Eingabefeld. Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: CI grün auf `2565267405` (Lauf 52300764789), läuft in der App. Belegt durch `ComposerWords.test.ts`, 6 und 7 durch die Messung im Browser. Offen: 1 (der Nutzer wählte Fassung a, ob am Handy, ist nicht belegt) und 8 (am Gerät ansehen).
