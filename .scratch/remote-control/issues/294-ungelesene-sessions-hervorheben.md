---
stage: verify
---

# 294: Sessions mit ungelesenen Nachrichten stehen in der Chatliste fett, gelesene feiner

**What to build:** Hat eine Session eine Antwort, die der Nutzer noch nicht gesehen hat, steht ihr Titel in der Chatliste kräftiger als heute. Ist alles gelesen, steht er feiner als heute.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-102 · Verwandt: 210 (Chats bleiben an ihrem Platz), 252 (offene Session am Handy), 263 (ans Ende rollen), 282, 285, 286

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „wenn eine session ungelesene/neue nachrichten hat soll sie fetter dargestellt werden in der chat liste. Session die alles gelesen haben sollen etwas feiner als heute dargestellt werden“

**Nutzen:** Man sieht beim Überfliegen, wo etwas Neues steht. Seit die Liste nicht mehr nach Aktivität springt (210), fehlt dieser Hinweis.

## Befund

- Alle Titel der Handyseite stehen gleich, halbfett (`font-semibold` in `RowButton.vue`). Die Zeile dient auch Backlog, Inbox, Berichten und Agenten.
- Ob jemand eine Session gelesen hat, weiß Minimap nicht. Einen Gelesen-Stand gibt es nur in der Agent Inbox am Rechner.
- Die Zeile vom Rechner nennt den Status und wie lange die Session ruht (`quietMs`), aber nicht, ob seither eine Antwort dazukam. Die Ruhezeit allein taugt nicht: Auch Werkzeuge und eigene Nachrichten setzen sie zurück.

**Folgerung:** Die Darstellung ist klein. Neu ist der Gelesen-Stand.

## Vorschlag

Ungelesen ist eine Session, wenn der Agent seit dem letzten Ansehen etwas geschrieben oder gefragt hat. Der Stand liegt am Rechner wie Favoriten und Reihenfolge und gilt so für alle Geräte.

## Abnahmekriterien

- [ ] Eine Session mit einer Antwort oder Frage des Agenten, die noch nicht zu sehen war, steht mit kräftigerem Titel in der Liste als heute; eine gelesene mit feinerem. Der Unterschied ist bei 390 px auf einen Blick zu erkennen.
  - Prüfung: review · Bilder, dazu am iPhone · Nutzer
- [x] Nicht als neu zählen: eigene Nachrichten, laufende Werkzeuge, Statuswechsel, Umbenennen, Verschieben und Wecknachrichten selbst. Die Antwort auf eine Weckung zählt.
  - Prüfung: standard · Unit-Test je Fall
- [x] Gelesen ist sie, sobald ihr Ende im geöffneten Chat zu sehen war, solange die App im Vordergrund ist. Wer weiter oben liest, das Handy sperrt oder nur das Menü der Zeile öffnet, hat das Neue nicht gelesen.
  - Prüfung: critical · Komponententest je Fall
- [x] Der Stand gilt auf jedem gekoppelten Gerät und übersteht Neuladen und Neustart. Auch was am Rechner im offenen Chat zu sehen war, gilt als gelesen.
  - Prüfung: standard · Unit-Test am Rechner und Komponententest
- [x] Beim ersten Start mit dieser Fassung gilt alles Vorhandene als gelesen.
  - Prüfung: standard · Unit-Test
- [ ] Zweige haben ihren eigenen Stand. Ist ein Baum zugeklappt (286), ist am obersten Chat zu erkennen, dass darunter Ungelesenes liegt.
  - Prüfung: standard · Komponententest
- [x] Der Wechsel ändert weder Höhe noch Zeilenumbruch noch Reihenfolge der Liste.
  - Prüfung: critical · Test im Browser mit langen Titeln bei 390 und 320 px
- [x] „Braucht dich“ bleibt davon getrennt erkennbar, auch wenn die Session gelesen ist. Die Zahl am Reiter ändert sich nicht.
  - Prüfung: standard · Komponententest
- [x] Vorleser hören „ungelesen“. Der feinere Titel hat weiter mindestens 4,5 zu 1 Kontrast.
  - Prüfung: standard · Komponententest, Messung
- [x] Backlog, Inbox, Berichte und Agenten sehen aus wie bisher.
  - Prüfung: standard · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Annahmen: Fett und fein betrifft den Titel, ohne zusätzlichen Punkt oder Zahl. Terminal-Sessions gehören nur dazu, wenn der Rechner ihre Antworten zuverlässig erkennt; sonst stehen sie wie gelesen da.
- 27.12.2026, Feedback: Für später denkbar, vom Nutzer nicht genannt: „Als ungelesen markieren“ im Menü der Zeile (285) und beim Öffnen eine Marke, ab der es neu ist.
- 27.12.2026, Projektleitung: Freigegeben, nach 291 und 252, vor 292, als eigener Push. Der Gelesen-Stand liegt am Rechner und gilt für alle Geräte. Die Annahmen gelten: nur der Titel ändert sich, ohne Punkt oder Zahl. Die Punkte „für später denkbar“ gehören nicht dazu.
- 28.12.2026, Umsetzung: Gebaut, noch nicht gepusht. Bild: `bilder/294-ungelesen.png` (390 und 320 px).
  - **Darstellung:** Ungelesene Titel sind kräftiger und heller, gelesene feiner. Beide haben dieselbe Laufweite: Bei 390 px deutsch und 320 px deutsch und englisch liegen alle Zeilen mit langen Titeln vor und nach dem Wechsel auf den Hundertstel Pixel gleich. Kontrast des feineren Titels: 12,7 zu 1.
  - **Was zählt:** Text oder Frage des Agenten. Solange er arbeitet, zählt nur seine offene Frage; was er unterwegs schreibt, zählt mit dem Ende.
  - **Gelesen** ist ein Chat, wenn sein Ende kurz im Bild stand (0,4 Sekunden) und nichts darüber lag. Am Rechner muss das Fenster dazu den Fokus haben, sonst gälte ein dort offener Chat als gelesen, während der Nutzer am Handy ist.
  - **Zweige:** Zuklappen (286) gibt es noch nicht. Versteckt „n weitere Zweige“ einen ungelesenen, steht der oberste Chat kräftiger da.
  - **Grenzen:** Sessions im Terminal stehen immer wie gelesen da. Bleibt das Fenster am Rechner mit Fokus und offenem Chat stehen, gilt Neues dort als gelesen, auch wenn niemand davorsitzt.
- 28.12.2026, Umsetzung: Auf #372 (`d406f9268f`), CI grün, läuft in der App. Belegt sind 2 bis 5 und 7 bis 10 (`chat-reads.test.ts`, `use-end-seen.test.ts`, `Unread.test.ts`, `NativeChat.reading.test.ts`; 7 und der Kontrast im Browser gemessen). 1: Bild liegt vor, der Nutzer prüft am iPhone. 6: Jeder Zweig hat seinen Stand; zugeklappte Bäume kommen erst mit 286.
