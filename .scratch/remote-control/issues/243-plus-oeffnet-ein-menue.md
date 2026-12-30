---
stage: verify
---

# 243: Das Plus im Eingabefeld öffnet ein Menü

**What to build:** Ein Tipp auf das Plus öffnet nur ein kleines Menü mit „Einfügen“ und „Foto oder Datei“. Jeder Weg steht genau einmal da und führt ohne zweite, gleiche Auswahl ans Ziel.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-047 · Verwandt: 51 (Bilder vom Handy), 52 (Eingabefeld auf jeder Seite), 134 und 231 (Eingabefeld nach dem Zielbild), 219 (Kopf bleibt ruhig), 227 (Bilder im Verlauf öffnen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „der plus button im composer soll nur ein menu öffnen, paste, photo, file, hier müssen wir darauf achten keine redundanz herzustellen“

**Nutzen:** Anhängen geht mit zwei Tipps, und das Eingabefeld bleibt dabei, wie es ist.

## Befund

**Belegt** (Code gelesen):

- Das Plus öffnet kein Menü, sondern klappt im Eingabefeld eine Reihe mit drei Knöpfen auf (`.ways` in `ComposerImages.vue`). Das Feld wächst dabei, und der Verlauf rückt.
- Die drei Wege gibt es schon: Zwischenablage, Fotos, Dateien. „Foto“ ist eine Dateiauswahl mit `accept="image/*"`, „Datei“ eine ohne Einschränkung.
- „Einfügen“ nimmt nur Bilder (`copiedImages`). Liegt Text in der Zwischenablage, meldet es, dass kein Bild da ist. Text fügt man über das Textfeld ein.
- Angenommen werden Bilder und Textdateien.

**Vermutet** (bekanntes Verhalten von iOS, hier nicht am Gerät geprüft): Eine Dateiauswahl ohne Einschränkung oder mit `image/*` öffnet in iOS erst ein eigenes Menü mit Fotomediathek, Kamera und Dateien. Nach „Datei“ stünden also noch einmal Fotos zur Wahl und nach „Foto“ noch einmal Dateien. Das ist vermutlich die Redundanz, die der Nutzer meint. Beschränkt `accept` auf andere Arten als Bilder, geht die Dateien-App direkt auf. Für Fotos lässt sich das Menü von iOS vermutlich nicht vermeiden.

## Abnahmekriterien

- [ ] Das Plus öffnet ein Menü am Knopf mit genau zwei Einträgen, jeweils Zeichen und Wort: „Einfügen“ und „Foto oder Datei“. Mit 246 kommt „Aus Minimap“ dazu. Das Eingabefeld wächst nicht, und weder Verlauf noch Kopf bewegen sich.
  - Prüfung: critical · Test im Browser, der die Lage misst, dazu am iPhone · Nutzer
- [x] Die heutige Reihe mit Knöpfen im Eingabefeld entfällt. Kein Weg steht an zwei Stellen von Minimap.
  - Prüfung: standard · Komponententest
- [ ] „Foto oder Datei“ öffnet am iPhone das Menü von iOS mit Mediathek, Kamera und Dateien, jedes einmal. Alle Bilder und Textdateien, die Minimap heute annimmt, sind wählbar. Unter Android und am Rechner geht die übliche Auswahl des Systems auf.
  - Prüfung: standard · Unit-Test · am iPhone · manual
- [x] „Einfügen“ übernimmt, was in der Zwischenablage liegt: ein Bild als Anhang, Text an der Schreibmarke. Kann der Browser das nicht, fehlt der Eintrag. Ein Nein zur Rückfrage von iOS ist kein Fehler.
  - Prüfung: standard · Unit-Test je Fall
- [x] Ein Tipp daneben, „Zurück“, Esc und die Wahl schließen das Menü. Angefangener Text, Schreibmarke und Tastatur bleiben, wie sie waren.
  - Prüfung: critical · Komponententest
- [x] Nimmt das Feld nur Text, ist das Modell ohne Bilder oder sind schon genug Anhänge da, nennt das Menü den Grund, statt einen Weg anzubieten, der scheitert.
  - Prüfung: standard · Komponententest
- [ ] Das Menü ist auf jeder Seite mit Eingabefeld gleich, liegt auch neben der Tastatur und bei 320 px ganz im Bild, und jeder Eintrag ist mindestens 44 px hoch. Es ist mit Tastatur und VoiceOver bedienbar.
  - Prüfung: standard · E2E

## Comments

- 27.12.2026, Feedback: Annahmen: Mit „nur ein menu“ ist gemeint, dass das Plus nichts im Eingabefeld aufklappt. Die Kamera bekommt keinen eigenen Eintrag, weil iOS sie unter „Foto“ vermutlich selbst anbietet. Dass „Einfügen“ auch Text nimmt, ist mein Vorschlag: Sonst bietet das Menü einen Weg an, der bei kopiertem Text scheitert. Vorschlag: mit 134 und 231 bauen, weil sich dort das Eingabefeld ohnehin ändert.
- 27.12.2026, Projektleitung: Angenommen mit 134 und 231, samt der Annahmen zu Kamera und Text. Bevor das Menü feststeht, wird am iPhone des Nutzers geprüft, was iOS nach „Foto“ und „Datei“ selbst anzeigt. Bis dahin ist die Ursache der Doppelung nur vermutet.
- 27.12.2026, Feedback: **Am iPhone des Nutzers geprüft** (iOS 27.2, vom Homescreen, Bildschirmfoto): Nach „Foto“ zeigt iOS ein eigenes Menü mit „Fotomediathek“, „Foto aufnehmen“ und „Dateien auswählen“. Die Doppelung ist damit für „Foto“ belegt. Nach „Datei“ ist noch nicht geprüft. Zwei Wege, der Nutzer ist gefragt:
  - **A, zwei Einträge (Vorschlag):** „Einfügen“ und „Foto oder Datei“. Der zweite öffnet das Menü von iOS, in dem Mediathek, Kamera und Dateien je einmal stehen. Nichts ist doppelt.
  - **B, drei Einträge:** „Einfügen“, „Foto“, „Datei“. „Datei“ geht mit eingeschränktem `accept` vermutlich direkt auf, aber nach „Foto“ steht „Dateien auswählen“ noch einmal da.
  - Wählt der Nutzer A, ändern sich die Kriterien zu „genau drei Einträge“, „Datei“ und „Foto“ entsprechend.
- 27.12.2026, Projektleitung: Bis zur Wahl des Nutzers zwischen A und B auf `needs-info`. Meine Empfehlung ist A.
- 27.12.2026, Feedback: **Der Nutzer hat A gewählt.** Titelsatz und Kriterien sind angepasst; die beiden Kriterien zu „Datei“ und „Foto“ sind zu einem geworden. Der dritte Eintrag „Aus Minimap“ kommt mit 246, das Menü soll dafür Platz haben.
- 27.12.2026, Umsetzung: Örtlich gebaut, noch nicht gepusht, die CI ist nicht gelaufen; Kriterien hake ich danach an. Das Plus öffnet ein Menü mit „Einfügen“ und „Foto oder Datei“, die Reihe im Feld ist weg. In Chromium bewegt das Menü weder Kopf noch Verlauf noch Feld, liegt ganz im Bild und schließt mit Tipp daneben und Esc; der Fokus bleibt im Text. Das Menü von iOS und die Rückfrage beim Einfügen sind am iPhone nicht geprüft.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 2, 4 belegt. Offen: 5: Test für „Zurück“. 6: Tests für ein Modell ohne Bilder und volle Anhänge. 7: E2E. 1, 3: iPhone; seit 246 hat das Menü einen dritten Eintrag.
- 28.12.2026, Umsetzung: **Fehler gefunden und behoben:** „Zurück“ schloss bei offenem Menü den ganzen Chat. Jetzt geht zuerst das Menü zu; Text, Schreibmarke und Fokus bleiben, und das nächste „Zurück“ verlässt den Chat (5). Dasselbe gilt für jedes Blatt ohne eigene Stelle im Verlauf, etwa die Suche aus 246. Ohne Bilder im Modell nennt das Menü den Grund (6, `Images.test.ts`). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 5,6. Der Rest braucht das iPhone oder VoiceOver.
