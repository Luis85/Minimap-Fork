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
- [ ] Der Verlauf selbst enthält keine Bilddaten. Sie kommen erst, wenn die Nachricht zu sehen ist, und ihr Platz steht vorher fest, sodass nichts springt.
  - Prüfung: standard · Unit-Test am Vertrag, dazu Test im Browser
- [ ] Der Rechner gibt nur Bilder heraus, die in diesem Chat gesendet wurden, nur an gekoppelte Handys mit Zugriff auf ihn und nur in den Formaten aus 51. Ein Pfad oder Dateiname vom Handy öffnet nichts.
  - Prüfung: critical · Unit-Test mit fremdem Chat, falscher Kennung und Pfad
- [ ] Bilder bleiben nicht im Speicher des Browsers liegen, wenn das Handy entkoppelt ist.
  - Prüfung: critical · Unit- und Komponententest
- [ ] Gibt es das Bild nicht mehr, sagt die Nachricht das an seiner Stelle.
  - Prüfung: standard · Komponententest
- [ ] Vorleser hören „Bild 1 von 2, öffnen“ oder Gleichwertiges; jedes Ziel misst mindestens 44 px.
  - Prüfung: review · Komponententest · manual

## Comments

- 26.12.2026, Feedback: Annahme: Es geht um die eigenen Bilder. Sie werden am besten aus dem vorhandenen Protokoll gelesen, nicht ein zweites Mal gespeichert. Textdateien (52) bleiben, wie sie sind.
- 26.12.2026, Projektleitung: Angenommen, zusammen mit 134, weil dort die Nachrichten im Verlauf neu entstehen.
