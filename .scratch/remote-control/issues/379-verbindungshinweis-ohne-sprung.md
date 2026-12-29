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
- [ ] Antippen nennt, seit wann die Verbindung fehlt, und bietet einen neuen Versuch an.
  - Prüfung: standard · Komponententest
- [ ] Der Hinweis verschwindet von selbst, sobald der Rechner wieder antwortet.
  - Prüfung: standard · Komponententest
- [ ] Alle Hinweise in diesem Bereich halten sich an dieselbe Regel.
  - Prüfung: standard · Liste der Verwendungen im Ticket · review
- [ ] Vorleser hören Abriss und Rückkehr je einmal. Farbe ist nicht das einzige Zeichen.
  - Prüfung: standard · Komponententest

## Comments

- 29.12.2026, Feedback: angelegt aus der Meldung im Eingang vom 28.12.2026, 16:01 Uhr. Annahme: „etwas weniger aufdringlich aber doch alarmierend“ heißt klein, farbig und an fester Stelle, nicht als Zeile über die ganze Breite.
- 29.12.2026, Projektleitung: Freigegeben für #372. Der Nutzer hat für den Merge Bedienung und Leistung gleichgestellt („UX/UI ist wichtig und blockiert“). Mit 374 zusammen bauen: Hinweis und Laden sollen gleich aussehen und sprechen.
