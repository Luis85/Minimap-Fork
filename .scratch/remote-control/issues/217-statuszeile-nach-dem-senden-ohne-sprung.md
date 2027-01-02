---
stage: verify
---

# 217: Nach dem Senden springt die Zeile von „Wird gesendet“ zu „Arbeitet“

**What to build:** Vom Tippen auf „Senden“ bis zur ersten Antwort steht eine Statuszeile an einem festen Platz; nur ihr Wort wechselt.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-020 · Verwandt: 28, 64 (Nachricht nach dem Lauf), 207 (Nachricht kurz doppelt), 218, 219, 134 (Chat nach dem Zielbild)

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidung 19

## Was passiert

Der Nutzer am 26.12.2026: „Wenn ich im Chat auf absenden drücke kommt die zeile „sending“ wenn dann der status zu working wechselt springt die zeile“. Später am selben Tag, zu einem Bildschirmfoto: „Vielleicht sollte es in der gleichen reihe und ausrichtung wie working stehen ubd auch einen zustands indikator haben“.

**Nutzen:** Man sieht ruhig, dass die Nachricht angekommen ist und der Agent beginnt.

## Was passieren sollte

„Wird gesendet“ steht links in derselben Reihe wie „Arbeitet“, ebenfalls mit einem Zeichen für den Zustand davor, und wird an dieser Stelle zu „Arbeitet“. Die eigene Nachricht darüber bewegt sich nicht.

## Schritte zum Nachstellen

1. Am Ende eines ruhenden Chats eine kurze Nachricht senden.
2. Auf die Zeile unter der Nachricht achten, bis „Arbeitet“ dasteht. Bei langsamer Verbindung ist es deutlicher.

## Ursache

**Belegt** (Code gelesen, auch im laufenden Stand `1fef366408`; Maße aus den Stilen gerechnet, nicht am Gerät gemessen):

- Es sind zwei verschiedene Zeilen. „Wird gesendet“ gehört zur Nachricht (`ChatMessage.vue`): rechts, 12 px Schrift, 4 px Abstand. „Arbeitet“ ist `ChatActivity.vue`: links mit Punkt, 13 px Schrift, 14 px Abstand, mindestens 24 px hoch.
- Dazwischen kann ein dritter Zustand liegen, in dem **keine** Zeile dasteht: Die Nachricht gilt als angekommen, sobald ihr Auftrag im Verlauf steht, auch wenn der Anbieter den Beginn noch nicht gemeldet hat (`arrivals.ts`). „Arbeitet“ kommt erst mit dem Status `running`. Unter der Nachricht stehen also nacheinander rund 22, 0 und 38 px.
- Wer am Ende liest, wird jedes Mal ans neue Ende gerollt. Darum bewegt sich der ganze Verlauf.
- Die Nachricht selbst wird beim Ankommen ein neues Element und bekommt ihren Kopierknopf (44 px); eine einzeilige wächst dadurch um etwa 2 px.
- Schreibt man **während** eines Laufs, verschwindet „Arbeitet“, solange gesendet wird (`running && sending === undefined`), und kommt danach wieder. Eine wartende Nachricht springt dabei von über der Zeile nach darunter (`WaitingMessages.vue`).

- Das Bildschirmfoto des Nutzers zeigt es: „Sending“ steht rechts unter der Nachricht, ohne Zeichen. Der Kopf des Chats meldet dabei noch „ready“.

Tests in 207 prüfen, dass die Nachricht genau einmal dasteht. Höhen und Plätze messen sie nicht.

## Abnahmekriterien

- [x] Senden, Ankommen und Beginn zeigen eine einzige Statuszeile mit gleicher Höhe und gleicher Kante. Zwischen „Wird gesendet“ und „Arbeitet“ gibt es keinen Augenblick ohne Zeile.
  - Prüfung: critical · Test im Browser, der in jedem Zustand misst · manual
- [x] „Wird gesendet“ hat an der Stelle des Punktes von „Arbeitet“ ein eigenes Zeichen in gleicher Größe. Beide Zustände sind auch ohne Farbe zu unterscheiden, und bei reduzierter Bewegung steht das Zeichen still.
  - Prüfung: review · Komponententest und Bilder · manual
- [x] Die eigene Nachricht steht in allen Zuständen an derselben Stelle: Ihre Oberkante bewegt sich um höchstens 1 px, sobald Tastatur und Eingabefeld eingeklappt sind.
  - Prüfung: critical · Test im Browser · manual
- [x] Dasselbe gilt mit Bildern, Dateien, mehreren Zeilen Text und den Daumen.
  - Prüfung: standard · Test im Browser · manual
- [x] Wer während eines Laufs schreibt, sieht „Arbeitet“ die ganze Zeit. Die neue Nachricht erscheint gleich dort, wo sie danach wartet oder nachgereicht steht.
  - Prüfung: standard · Komponententest für Warten und Nachreichen · manual
- [x] Beginnt der Agent nicht, bleibt „Arbeitet“ nicht stehen: Die Zeile sagt dann, was der Rechner meldet, oder verschwindet.
  - Prüfung: standard · Komponententest mit einem Anbieter, der nie beginnt
- [x] Kommt die Nachricht nicht an, steht sie wieder im Eingabefeld, und der Grund steht da.
  - Prüfung: standard · vorhandene Tests
- [ ] Vorleser hören den Wechsel einmal, nicht jede Sekunde der Laufzeit.
  - Prüfung: review · Komponententest, dazu VoiceOver · manual

## Comments

- 26.12.2026, Feedback: Die gemeinsame Zeile steht links wie „Arbeitet“ heute; das hat der Nutzer bestätigt. Annahme: Zwischen Ankommen und Beginn darf sie schon „Arbeitet“ sagen.
- 26.12.2026, Umsetzung: gebaut, noch nicht gepusht. Vom Senden bis zur Antwort steht eine einzige Zeile da (`ChatActivity.vue`), ganz unten links: erst ein Ring mit „Wird gesendet“, dann der Punkt mit „Arbeitet“.
  - Im Browser in jedem Bild gemessen, bei 390 und 320 px, Rechner nachgestellt mit 0,7 s bis zum Ankommen und 1,4 s bis zum Beginn: kurze Nachricht, drei Zeilen, Bild, Daumen, Nachreichen und Warten. Immer genau eine Zeile, 24 px hoch, dieselbe Kante; Zeile und Nachricht bewegten sich um 0 px.
  - Mit Bild sprang es zunächst weiter, um bis zu 160 px: Das Eingabefeld zeigte die Bilder, bis der Rechner antwortete. Jetzt leert es sich gleich wie der Text; kommt die Nachricht nicht an, stehen beide wieder da.
  - Beim Nachreichen bleibt „Arbeitet“ stehen, daneben „Wird gesendet“. Eine Nachricht, die warten wird, erscheint gleich unter der Zeile an ihrem späteren Platz.
  - Die Annahme aus dem Feedback gilt: Zwischen Ankommen und Beginn steht „Arbeitet“. Nimmt der Rechner den Auftrag nicht an, verschwindet die Zeile, und der Grund steht da.
  - Die Messung steht auch im E2E-Fall „Eine Session vom Handy starten“; er lief örtlich nicht, das macht die CI. Am iPhone und mit VoiceOver nicht geprüft.
- 26.12.2026, Umsetzung: `Entwurf grün` für `5bb0b050ff` ([Lauf 52001255580](https://github.com/MichaelKayos/Minimap/actions/runs/52001255580)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen: Vorleser, mit VoiceOver nicht geprüft. Gemessen in einem nachgestellten Browser, nicht am iPhone.
