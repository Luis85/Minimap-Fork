# 379: „Verbindung verloren“ verschiebt nichts und drängt sich nicht auf

**What to build:** Reißt die Verbindung ab, ist das am Handy sofort zu erkennen, ohne dass sich die Seite bewegt oder etwas verdeckt wird, das man gerade liest oder bedient.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-144 · Verwandt: 137 (Hinweise nach dem Zielbild), 219 (Sprünge im Chat), 374 (Laden), 380 (falscher Alarm)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 28.12.2026, über den Eingang: „das muss auch etwas weniger aufdringlich aber doch alarmierend dargestellt werden, die notices row lässt das layout springen“

## Was passieren sollte

Der Hinweis fällt auf, drängt sich aber nicht vor. Kommt oder geht er, bleibt alles andere an seinem Platz.

## Schritte zum Nachstellen

1. Am Handy einen Chat öffnen.
2. Die Verbindung kurz trennen, etwa mit dem Flugmodus, und wieder herstellen.
3. Der Inhalt rutscht nach unten und danach wieder nach oben.

## Ursache

**Belegt** (nur gelesen, 29.12.2026): In `PhoneFrame.vue` steht der Bereich `notice` als eigene Zeile über `main`. Jeder Hinweis darin nimmt der Seite Höhe weg. Laut Eingang betrifft das auch „Neue Fassung“ und `ScreenNotice`; das ist beim Bau zu prüfen. 137 verlangt Hinweise „über allem“, nennt das Springen aber nicht.

## Abnahmekriterien

- [ ] Kommt oder geht der Hinweis, verschiebt sich nichts: weder Kopf noch Verlauf, Liste, Eingabefeld oder Navigation. Das gilt auch mit offener Tastatur.
  - Prüfung: critical · Messung im Browser bei 390 und 320 px, danach am iPhone · Nutzer
- [ ] Er ist kleiner als heute, in einer Warnfarbe und auf jeder Seite an derselben Stelle zu finden. Er verdeckt weder Titel noch Bedienbares.
  - Prüfung: review · Bilder hell und dunkel, deutsch und englisch · Nutzer
- [x] Antippen nennt, seit wann die Verbindung fehlt, und bietet einen neuen Versuch an.
  - Prüfung: standard · Komponententest
- [x] Der Hinweis verschwindet von selbst, sobald der Rechner wieder antwortet.
  - Prüfung: standard · Komponententest
- [x] Alle Hinweise in diesem Bereich halten sich an dieselbe Regel.
  - Prüfung: standard · Liste der Verwendungen im Ticket · review
- [x] Vorleser hören Abriss und Rückkehr je einmal. Farbe ist nicht das einzige Zeichen.
  - Prüfung: standard · Komponententest

## Comments

- 29.12.2026, Feedback: angelegt aus der Meldung im Eingang vom 28.12.2026, 16:01 Uhr. Annahme: „etwas weniger aufdringlich aber doch alarmierend“ heißt klein, farbig und an fester Stelle, nicht als Zeile über die ganze Breite.
- 29.12.2026, Projektleitung: Freigegeben für #372. Der Nutzer hat für den Merge Bedienung und Leistung gleichgestellt („UX/UI ist wichtig und blockiert“). Mit 374 zusammen bauen: Hinweis und Laden sollen gleich aussehen und sprechen.
- 29.12.2026, Umsetzung: **Gebaut.** Der Hinweis steht jetzt in der zweiten Zeile der Titelleiste, statt der Angaben zur Ansicht: ein kleines Zeichen und „Getrennt“ in der Warnfarbe, auf jeder Seite an derselben Stelle. Ein Tipp öffnet ein Blatt mit „Verbindung verloren“, der Uhrzeit und „Erneut versuchen“. Die Zeile über dem Inhalt gibt es nicht mehr.
  - **Alle Hinweise dieses Bereichs** kommen aus `use-top-line.ts` und halten sich an denselben Platz: keine Verbindung, was eben nicht ging, neue Fassung der Seite. Von mehreren gilt der wichtigste in dieser Reihenfolge. Hinweise einer einzelnen Ansicht (`ScreenNotice`, etwa „nicht gespeichert“ am Agenten) gehören zu deren Inhalt und sind nicht Teil davon.
  - **Gemessen im Browser** bei 390 und 320 px, je Abriss und Rückkehr, in Projekte, Chats, Chat, Chat mit Tastatur, Backlog, Pull Request, Inbox, Einstellungen und Agenten: Kopf, Inhalt, Eingabefeld und Navigation bewegen sich um 0 px. Zwei Ausschläge sind keine Verschiebung: das drehende Zeichen beim Aktualisieren im Backlog und das Wort „Verbunden“ in den Einstellungen, das sich ändert.
  - **Mit behoben:** Im Backlog verschwanden ohne Verbindung die Menüs an den Zeilen, und die Zeilen rückten nach. Sie bleiben jetzt stehen und sind gesperrt. Ein Pull Request, der noch lud, meldete den Fehlschlag ein zweites Mal; jetzt lädt er nach der Rückkehr von selbst weiter.
  - **Belege:** `TopLine.test.ts` (12 Fälle), Bilder deutsch und englisch angesehen. Die Handyseite hat nur ein dunkles Schema, helle Bilder gibt es deshalb nicht.
  - **Offen für den Nutzer:** die ersten beiden Kriterien am iPhone, auch mit offener Tastatur.
