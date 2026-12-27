---
stage: verify
resolved_from: ready-for-agent
---

# 207: Eine gesendete Nachricht steht kurz doppelt im Verlauf

**What to build:** Nach dem Senden vom Handy steht die eigene Nachricht manchmal für einen Moment zweimal im Verlauf.

**Type:** bug

**Status:** resolved

Meldung: FB-010 · Verwandt: 28 (eigener Text steht sofort da), 58 (ohne Flackern), 64 (Nachricht nach dem Lauf), 202 und 206 (ändern ebenfalls das Senden)

## Was passiert

Nach dem Senden vom Handy steht die eigene Nachricht manchmal für einen Moment zweimal im Verlauf.

Vom Nutzer am 26.12.2026: „wenn ich in remote control eine nachricht aus dem composer verschicke, sehe ich meinen prompt manchmal zweimal im verlauf für einen kurzen moment“

## Was passieren sollte

Die Nachricht steht vom Tippen auf „Senden“ an genau einmal da. Aus „unterwegs“ wird die angekommene Nachricht an derselben Stelle, ohne Sprung.

**Nutzen:** Man muss sich nicht fragen, ob die Nachricht doppelt beim Agenten ankam.

## Schritte zum Nachstellen

Tritt nicht jedes Mal auf, am ehesten bei langsamer Verbindung.

1. Einen Chat am Handy öffnen und bis zum Ende des Verlaufs gehen.
2. Eine Nachricht senden.
3. Den Verlauf beobachten, bis der Hinweis „unterwegs“ verschwindet.

Im Test: Der neue Verlauf mit der Nachricht kommt an, bevor die Antwort auf das Senden da ist.

## Ursache

**Belegt (im Code gelesen, Stand `861968f205`):** Dieselbe Nachricht wird aus zwei Quellen gezeigt, und nichts gleicht sie ab.

- `prompt()` in `src/renderer/src/phone/composables/use-session.ts:76` setzt `sending` sofort; `ChatHistory.vue:113` zeigt es als eigene Zeile unter dem Verlauf.
- `sending` endet erst, wenn die Antwort auf das Senden da ist und danach auch `refresh()` fertig ist (Zeilen 59 bis 61 und 84).
- Unabhängig davon lädt `use-live.ts` den Verlauf neu, sobald der Rechner eine Änderung meldet. Enthält er die Nachricht schon, während `sending` noch gilt, stehen beide da.
- Eine Nachricht, die auf das Ende des Laufs wartet, steht genauso doppelt, wenn sie schon in `view.waiting` ist (`WaitingMessages.vue`).

**Vermutet:** Genau diese Überschneidung sieht der Nutzer; am Gerät nicht nachgestellt. Dass die Nachricht zweimal beim Agenten ankommt, ist unwahrscheinlich: Sie trägt eine Kennung, und der Rechner nimmt dieselbe Kennung nur einmal an (Ticket 54).

## Abnahmekriterien

- [x] Ein Test stellt den Fehler nach und besteht nach der Korrektur; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Komponententest: Verlauf kommt vor der Antwort auf das Senden, zugleich und danach · manual
- [x] Dasselbe gilt für eine Nachricht, die auf das Ende des Laufs wartet.
  - Prüfung: standard · Komponententest · manual
- [x] Die Nachricht fehlt zwischen „unterwegs“ und „angekommen“ zu keinem Zeitpunkt, und der Verlauf springt nicht.
  - Prüfung: standard · Komponententest · manual
- [x] Wer denselben Text absichtlich zweimal hintereinander sendet, sieht ihn zweimal.
  - Prüfung: standard · Komponententest · manual
- [x] Mit Bildern und Dateien und bei Terminal-Sessions gilt dasselbe.
  - Prüfung: standard · Komponententest · manual
- [x] Kommt die Nachricht nicht an, verschwindet sie aus dem Verlauf und steht wieder im Eingabefeld.
  - Prüfung: standard · Komponententest · manual

## Comments

- 26.12.2026, Feedback: Ein Vergleich nur nach Text reicht nicht, weil gleiche Nachrichten wie „weiter“ oder „accepted“ (206) oft vorkommen. Die Kennung des Auftrags (`request`) steht heute nicht im Verlauf, den der Rechner schickt.
- 26.12.2026, Projektleitung: angenommen. Kommt vor 202 und 206, weil alle drei das Senden ändern. Abgleich über die Kennung des Auftrags, nicht über den Text.
- 26.12.2026, Umsetzung: Gebaut. Die Kennung, die das Handy jedem Senden mitgibt, ist jetzt auch die des Auftrags im Verlauf und in der Warteschlange; der Rechner nennt sie mit dem Verlauf. Sobald sie dort steht, verschwindet die eigene Zeile „unterwegs“, vorher nie, auch nicht, wenn das Nachladen scheitert. Nebenbei gilt dieselbe Kennung nun auch nach einem Neustart der App: Noch einmal geschickt, geht der Auftrag nicht noch einmal ab. Eine Terminal-Session zeigt den Bildschirm statt eines Verlaufs, dort gab es nichts Doppeltes. Bilder und Dateien gehen denselben Weg.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `5fe98d415e` ([Lauf 51973853913](https://github.com/MichaelKayos/Minimap/actions/runs/51973853913)) mit Unit-Tests und E2E unter Linux. Die Tests mit Bild und Datei (`Images.test.ts`) kamen danach dazu und sind örtlich grün.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
