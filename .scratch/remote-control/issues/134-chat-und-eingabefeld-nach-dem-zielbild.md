---
stage: verify
---

# 134: Chat, neuer Chat und Eingabefeld nach dem Zielbild

**What to build:** Ein Chat lässt sich mit den neuen Bausteinen lesen, beantworten und beginnen; was selten gebraucht wird, liegt unter „Mehr“.

**Type:** task

**Blocked by:** 133

**Status:** ready-for-agent

Plan: [Informationsarchitektur](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/informationsarchitektur.md), C3 bis C5, C8 · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md), „Eingabefeld“, „Blatt“

**Nutzen:** Der Chat ist die meistbenutzte Ansicht. Ein ruhiger Kopf und ein einziges Eingabefeld lassen mehr Platz zum Lesen.

## Hinweise zum Bau

- Das Eingabefeld hat viele erarbeitete Eigenschaften: Entwurf je Stelle, Warteschlange (64), ein Platz für Senden und Unterbrechen (79), Einklappen nach dem Senden (202), Anhänge (51). Sie bleiben alle.
- Neben „Senden“ steht nur „PR erstellen“ (212).
- Ob die Chat-Komponenten von Nuxt UI taugen, lässt das Design-System offen; im Zweifel beim eigenen Verlauf bleiben.

## Abnahmekriterien

- [ ] Kopf, Verlauf, Rückfrage, Freigabe, Terminal, neuer Chat und Entwurf einer Idee sehen aus wie in `#C3`, `#C3=terminal`, `#C4` und `#C5`.
  - Prüfung: review · Bilder · manual
- [ ] Der Kopf zeigt höchstens zwei Aktionen, mit dem Knopf zur Mindmap (274) drei. Umbenennen, belegter Kontext, „Bei Änderung wecken“ und Archivieren stehen unter „Mehr“; Archivieren fragt nach.
  - Prüfung: standard · Komponententest · manual
- [x] „Mehr zum Chat“ nennt auch den verknüpften Pull Request (aus 221).
  - Prüfung: standard · Komponententest
- [x] Ein angefangener Text übersteht jeden Wechsel der Ansicht, ein Neuladen und eine getrennte Verbindung.
  - Prüfung: critical · Komponententest
- [ ] Bei einem Verlauf mit 500 Nachrichten rollt der Chat nicht spürbar langsamer als vorher; die Werte stehen in den Comments.
  - Prüfung: standard · Messung vorher und nachher · manual
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [x] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 27.12.2026, Projektleitung: Aus 219: Beim Antippen kommt unter dem leeren Feld die Zeile mit den Knöpfen dazu, das Feld macht dabei einen Satz von 48 px (`.rests:not(:focus-within)` in `PhoneComposer.vue`). Bitte hier mit lösen: Das Feld geht in einer einzigen Bewegung an seinen Platz. Stört es den Nutzer schon vorher, wird es vorgezogen.
- 27.12.2026, Umsetzung: **Kopf, Verlauf, Terminal und Entwurf gebaut**, örtlich auf `halt/134`, noch nicht gepusht; die CI ist nicht gelaufen, E2E auch nicht. Kriterien hake ich danach an.
  - Kopf: höchstens der Pull Request und der Kreis, der „Mehr zum Chat“ öffnet. Die Mindmap liegt jetzt im Blatt. Statt Anbieter und Modell steht dort weiter das Projekt mit dem Zeichen des Anbieters, weil die Liste Chats aller Projekte zeigt; das Modell steht im Blatt.
  - Verlauf: eigene Nachrichten als Blase ohne Rahmen, wartende gestrichelt. Das eigene Gerüst bleibt, keine Chat-Komponenten von Nuxt UI. Zweige behalten den Bogen aus dem Verlauf. Die Knöpfe an jeder Nachricht bleiben schlichte Knöpfe.
  - Terminal im Kasten, bei 320 px stehen die Tasten in zwei Zeilen. Der Entwurf hat Überschriften und Karten wie `#C5`; „Gespräch“ und „Entwurf“ bleiben als Umschalter, eine eigene Ansicht wird er nicht.
  - Neuer Chat: Ordner, Berechtigung und Modell bleiben am Eingabefeld (Form a aus 231) und werden keine Auswahlfelder darüber wie in `#C4`.
  - Verlauf mit 500 Nachrichten, Chromium, 390 × 844 px, Rechner vierfach gedrosselt, je fünf Läufe: Median je Bild vorher 16,7 ms, nachher 16,7 ms; Bilder über 25 ms von 180 vorher 2 bis 3, nachher 2 bis 4; das längste Bild vorher 33 bis 50 ms, nachher 33 bis 67 ms; Layout beim Öffnen vorher 98 bis 127 ms, nachher 99 bis 132 ms. Am iPhone nicht gemessen.
  - Geänderte Testerwartungen: `PullFromChat.test.ts` findet den Knopf der Leiste über seine Stelle statt über die Klasse `.primary`, `Place.test.ts` das Ergebnis über den Bereich statt über `.outcome`. Am Verhalten änderte sich dort nichts.
  - Bilder in Chromium bei 390 und 320 px auf Deutsch angesehen: nichts ragt hinaus, alle Knöpfe sind mindestens 44 px groß. Offen: Englisch, Kontrast und das iPhone.
- 27.12.2026, Umsetzung: **Entwurf, Englisch und Kontrast nachgeprüft**, örtlich, noch nicht gepusht.
  - **Entwurf:** Neuer Test in `Place.test.ts`: Der angefangene Text übersteht den Weg über Projekte, Backlog und Einstellungen, eine getrennte Verbindung und das Weiterschreiben währenddessen. Das Neuladen prüften schon vorhandene Tests.
  - **Englisch** bei 390 und 320 px (Chat, leerer Chat, Idee-Entwurf, Terminal): nichts ragt hinaus, alle Knöpfe messen mindestens 44 px. Der frühere englische Lauf stand in Wahrheit auf Deutsch, weil die Seite ihre Sprache vom Rechner nimmt; seine Bilder zählen nicht.
  - **Kontrast** in denselben Ansichten, dunkel: niedrigster Wert 7,46 zu 1. Nicht gemessen: Platzhalter in Feldern, gesperrte Knöpfe, Rückfrage und Freigabe.
  - **Offen:** Alte Stile in `phone.css` brauchen noch Ansichten aus 135 bis 137; sie gehen mit dem letzten dieser Tickets.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 3, 4 belegt. Offen: 8: Alte Stile stehen noch in `phone.css`. 7: Kontrast von Rückfrage, Freigabe und Platzhaltern nicht gemessen. 2: Mit der Mindmap stehen drei Aktionen im Kopf; das ist in 274 erlaubt, das Kriterium nennt noch zwei. 5: am iPhone. 1, 6: Bilder, Liste der E2E.
- 27.12.2026, Projektleitung: Kriterium zum Kopf an die Zusage zu 274 angepasst.
- 28.12.2026, Umsetzung: `phone.css` durchgesehen: Jede Regel dort wird noch gebraucht, alte Stile sind keine mehr übrig (8). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 8. Der Rest braucht das iPhone oder VoiceOver.
