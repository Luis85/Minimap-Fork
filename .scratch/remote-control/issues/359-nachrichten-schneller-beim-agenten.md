# 359: Vom Senden bis zur ersten Antwort vergeht zu viel Zeit

**What to build:** Eine Nachricht vom Handy ist in weniger als einer Sekunde am Rechner bestätigt, und der Agent beginnt spürbar früher.

**Type:** bug

**Blocked by:** 350

**Status:** needs-triage

Meldung: FB-138 · Verwandt: 313 und 350 (Auslastung des Hauptprozesses), 296 (Start messen), 358 (sagen, was geschieht)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 28.12.2026: „Das senden von nachrichten dauert sehr lange, der nutzer versteht auch schlecht was passiert“

## Was passieren sollte

Wer sendet, bekommt sofort eine Bestätigung und wartet danach nur noch auf den Agenten, nicht auf Minimap.

## Schritte zum Nachstellen

1. Einen ruhenden Chat am Handy öffnen und eine kurze Nachricht senden.
2. Die Zeit messen, bis „Arbeitet“ und bis das erste Wort der Antwort erscheint.
3. Dasselbe, während am Rechner andere Chats arbeiten.

## Ursache

**Gemessen** (an den gespeicherten Zeiten von 433 Läufen auf diesem Rechner, nur Zahlen gelesen; alle Läufe, nicht nur vom Handy):

| Ab Annahme im Rechner bis | Hälfte der Läufe | 90 % der Läufe | 99 % der Läufe |
| --- | --- | --- | --- |
| Agent gestartet | 1,4 s | 2,3 s | 5,7 s |
| erste Ausgabe | 4,8 s | 8,3 s | 22,7 s |

Der Weg vom Handy zum Rechner und die Prüfungen davor stecken nicht in diesen Zahlen; sie sind nicht gemessen.

**Belegt** (nur gelesen):

- Vor dem Start laufen mehrere Prüfungen nacheinander: Einträge auflösen, Ordner freigegeben, Einstellungen des Laufs, dann Kontext und Arbeitsstand (`native-chat.ts`, `start-native.ts`).
- Das Handy bekommt seine Antwort erst danach und lädt dann noch einmal den Chat.
- Ist der Hauptprozess ausgelastet (313, 350), wartet jeder dieser Schritte.

**Vermutet:** Der größte Teil bis zur ersten Ausgabe ist der Start des Anbieters und sein Modell. Was davon Minimap gehört, muss die Messung zeigen.

## Abnahmekriterien

- [ ] Zuerst wird gemessen, vom Tipp auf „Senden“ bis zur ersten Ausgabe, je Schritt: Weg zum Rechner, Prüfungen, Start des Agenten, erste Ausgabe. In Ruhe und mit drei arbeitenden Chats. Die Zahlen stehen hier.
  - Prüfung: critical · Messung an der laufenden App
- [ ] Nach der Messung steht fest, welche Schritte verkürzt werden, mit Ziel je Schritt.
  - Prüfung: critical · review
- [ ] Der Rechner bestätigt den Eingang in 90 % der Fälle in unter einer Sekunde, auch mit drei arbeitenden Chats.
  - Prüfung: critical · Messung vorher und nachher · Nutzer
- [ ] Prüfungen, die nicht voneinander abhängen, laufen gleichzeitig. Keine Prüfung von Rechten entfällt.
  - Prüfung: critical · review, vorhandene Tests
- [ ] Geprüft und mit Ergebnis festgehalten ist, ob der Agent schon beim Tippen vorbereitet werden kann, ohne dass Kosten oder ein Lauf entstehen.
  - Prüfung: standard · Untersuchung

## Comments

- 28.12.2026, Feedback: Nach 350 messen, sonst misst man vor allem dessen Ursache mit. 358 hilft unabhängig davon sofort.
- 28.12.2026, Projektleitung: Freigegeben ist zunächst nur die Messung (erstes und zweites Kriterium), gleich nach 350. Was danach gebaut wird und ob es vor den Merge von #372 gehört, wird mit den Zahlen entschieden.
- 29.12.2026, Feedback: Aus dem Eingang vom 28.12.2026, 16:03 Uhr: „auch das senden von prompts dauert sehr lange, insgesamt fühlt sich remote control hakelig an mit viel latenz“. Beim Messen bitte 380 mitprüfen: Ein Auftrag kann vermutlich an einer eben geschlossenen ruhenden Verbindung scheitern und kostet dann mindestens 2 s.
