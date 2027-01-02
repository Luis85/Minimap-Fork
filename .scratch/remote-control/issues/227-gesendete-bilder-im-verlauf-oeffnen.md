---
stage: verify
---

# 227: Gesendete Bilder lassen sich im Verlauf öffnen

**What to build:** An einer eigenen Nachricht steht jedes mitgeschickte Bild als kleine Vorschau; ein Tipp öffnet es groß.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-031 · Verwandt: 51 (Bilder in Nachrichten), 52 (Dateien), 218 (Verlauf bleibt ruhig), 225 (Wischen von überall), 134 (Chat nach dem Zielbild)

## Anlass

Der Nutzer am 26.12.2026: „Was noch fehlt ist, wenn ich ein Bild schicke möchte ich es im verlauf nochmal öffnen können“.

**Nutzen:** Man sieht später noch, worauf sich eine Nachricht und die Antwort darauf bezogen.

## Befund

**Belegt** (nur gelesen):

- Der Verlauf bekommt nur die Zahl der Bilder (`chat-history.ts`) und zeigt sie als Zeile mit Zeichen (`ChatMessage.vue`). Das ist in `src/shared/remote/images.ts` so festgehalten.
- Der Auftrag merkt sich am Rechner die Namen der Anhänge (`bild-1.jpeg`), nicht ihren Inhalt.
- Bei einem Chat mit Claude liegen die Bilder im Protokoll der CLI auf dem Rechner: In einem Chat mit vier gesendeten Bildern waren alle vier dort, je 280 bis 450 KB als Text.
- Das Handy verkleinert Bilder vor dem Senden, höchstens fünf je Nachricht.

**Offen:** Ob andere Anbieter die Bilder ebenso aufheben, und was nach einer Verdichtung oder dem Aufräumen der Protokolle bleibt.

## Abnahmekriterien

- [ ] Jedes gesendete Bild steht als Vorschau an seiner Nachricht, auch nach Neuladen, Neustart der App und auf einem anderen gekoppelten Handy.
  - Prüfung: standard · Unit- und Komponententest · manual
- [ ] Ein Tipp öffnet das Bild groß. Vergrößern mit zwei Fingern geht; Schließen mit Knopf und „Zurück“ führt zur selben Stelle im Verlauf.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [x] Der Verlauf selbst enthält keine Bilddaten. Sie kommen erst, wenn die Nachricht zu sehen ist, und ihr Platz steht vorher fest, sodass nichts springt.
  - Prüfung: standard · Unit-Test am Vertrag, dazu Test im Browser
- [x] Der Rechner gibt nur Bilder heraus, die in diesem Chat gesendet wurden, nur an gekoppelte Handys mit Zugriff auf ihn und nur in den Formaten aus 51. Ein Pfad oder Dateiname vom Handy öffnet nichts.
  - Prüfung: critical · Unit-Test mit fremdem Chat, falscher Kennung und Pfad
- [x] Bilder bleiben nicht im Speicher des Browsers liegen, wenn das Handy entkoppelt ist.
  - Prüfung: critical · Unit- und Komponententest
- [x] Gibt es das Bild nicht mehr, sagt die Nachricht das an seiner Stelle.
  - Prüfung: standard · Komponententest
- [ ] Vorleser hören „Bild 1 von 2, öffnen“ oder Gleichwertiges; jedes Ziel misst mindestens 44 px.
  - Prüfung: review · Komponententest · manual

## Comments

- 26.12.2026, Feedback: Annahme: Es geht um die eigenen Bilder. Sie werden am besten aus dem vorhandenen Protokoll gelesen, nicht ein zweites Mal gespeichert. Textdateien (52) bleiben, wie sie sind.
- 26.12.2026, Projektleitung: Angenommen, zusammen mit 134, weil dort die Nachrichten im Verlauf neu entstehen.
- 27.12.2026, Umsetzung: Örtlich gebaut auf `halt/134`, noch nicht gepusht, darum ist kein Kriterium angehakt.
  - **Weg:** Der Verlauf nennt je Nachricht nur Stelle und Auftrag (`pictures`). Das Handy holt jedes Bild einzeln mit Chat, Auftrag und Nummer (`/image/…`). Der Rechner sucht den Auftrag im Verlauf dieses Chats oder in dem, was der Zweig geerbt hat, und liest das Bild aus dem Protokoll von Claude Code, im Ordner des jeweiligen Kontos. Gespeichert wird nichts zusätzlich, weder am Rechner noch im Browser.
  - **Gleiche Nachrichten** (gleicher Text, gleiche Bildnamen) zählt er vom Ende. Fehlt im Protokoll eine davon, zeigt er keine dieser Gruppe, statt ein falsches Bild.
  - **Grenzen:** Codex, Ollama und Gemini zeigen weiter nur die Zahl; ob sie Bilder aufheben, ist nicht untersucht. Bilder, die am Rechner angehängt wurden, erscheinen, wenn sie höchstens so groß sind wie eines vom Handy, sonst steht dort „Bild nicht mehr da“. Eine wartende Nachricht zeigt weiter die Zahl. Was nach einer Verdichtung im Protokoll bleibt, ist nicht am echten Protokoll geprüft.
  - **Geprüft:** Unit- und Komponententests, darunter fremder Chat, falsche Kennung und Pfad. Im Browser mit 390 und 320 px: Kacheln 88 × 88 px, Höhe des Verlaufs vor und nach dem Laden gleich, geladen wird nur Sichtbares, zwei Finger vergrößern nur das Bild und nicht die Seite, „Zurück“ führt an dieselbe Stelle und auf dieselbe Kachel.
  - **Offen:** iPhone, Vorleser, ein echter Chat mit Bildern.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 3, 4, 6 belegt. Offen: 5: Test, dass Bilder nicht im Zwischenspeicher des Browsers bleiben. 1, 2, 7: Neustart, iPhone, Vorleser von Hand.
- 28.12.2026, Umsetzung: Fehlender Test ergänzt (`chat-images.test.ts`): Der Rechner schickt Bilder mit `no-store`, und nach dem Entkoppeln gibt er keines mehr heraus (5). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 5. Der Rest braucht das iPhone oder VoiceOver.
