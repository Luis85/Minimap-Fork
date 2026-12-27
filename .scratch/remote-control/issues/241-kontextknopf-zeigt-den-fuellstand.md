---
stage: verify
---

# 241: Der Kontextknopf zeigt, wie voll das Kontextfenster ist

**What to build:** Der Knopf im Kopf des Chats zeigt auf einen Blick den Füllstand des Kontextfensters, auch bei Claude, wo der Kreis heute immer leer bleibt.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-045 · Verwandt: 60 (Kontextanzeige), 221 und 230 („Mehr zum Chat“), 134 (Kopf nach dem Zielbild), 242 (weitere Zahlen im Blatt)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 27.12.2026: „der more about this chat modal sieht passend aus, der button aber noch nicht. Ich möchte, dass er ein indikator für das kontextwindow der session ist.“

Bei Chats mit Claude ist der Knopf ein leerer, blasser Kreis ohne Zahl. Er sieht nicht nach einer Anzeige aus.

## Was passieren sollte

Der Kreis füllt sich mit dem Kontextfenster und nennt den Prozentwert. Ist der Wert berechnet und nicht vom Anbieter gemeldet, steht „ca.“ oder „≈“ dabei.

## Schritte zum Nachstellen

1. Am Handy einen Chat mit Claude öffnen, der schon geantwortet hat.
2. Auf den Knopf rechts im Kopf sehen: leerer Kreis, keine Zahl.
3. Den Knopf antippen: Das Blatt nennt belegte Token und Grenze, der Wert ist also bekannt.

## Ursache

**Belegt** (Code und die gespeicherten Chats dieses Rechners gelesen, ohne Inhalte):

- `contextOf` in `src/shared/remote/native-state.ts` setzt `fraction` nur bei `origin === 'reported'`. `ContextMeter.vue` zeichnet Bogen und Zahl nur mit `fraction`.
- Für Claude ist der Wert in der Regel `estimated`: `src/main/adapters/claude-native/context-usage.ts` berechnet ihn aus dem letzten Modellaufruf und der Fenstergröße. Von 15 gespeicherten Chats haben 13 einen Wert, keiner davon ist `reported`. Der Kreis war also bei allen leer.
- Das ist so gewollt: `contextView` nennt als Regel (D40, Sollfall S-47), dass eine Schätzung keinen Prozentbalken zeigt. Der Wunsch des Nutzers ändert diese Regel, mindestens für das Handy.
- Ist ein Pull Request verknüpft, zeigt der Knopf nur den Kreis ohne Zahl (`short`), ebenso unter 360 px Breite.
- Nach einem Neustart gilt der Wert als „zuletzt bekannt“, und der Knopf wird blass.

## Abnahmekriterien

- [x] Bei einem Chat mit Claude, Codex und Ollama zeigt der Knopf nach der ersten Antwort Bogen und Prozentwert. Ein berechneter Wert ist als solcher erkennbar, im Knopf knapp und im Blatt mit Worten.
  - Prüfung: critical · Unit-Test je Herkunft
- [x] Bogen, Zahl im Knopf und Angaben im Blatt stimmen überein.
  - Prüfung: critical · Unit-Test
- [ ] Der Füllstand ist auch neben einem Pull Request und bei 320 px ablesbar, mindestens am Bogen. Der Titel des Chats bleibt lesbar.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer
- [x] Die Stufen „wird voll“ und „fast voll“ gelten auch für berechnete Werte und sind nicht nur an der Farbe erkennbar.
  - Prüfung: standard · Unit-Test
- [x] Ist noch nichts gemessen, sieht der Knopf anders aus als bei 0 %. Der zuletzt bekannte Wert nach einem Neustart bleibt sichtbar und ist als solcher erkennbar.
  - Prüfung: critical · Unit-Test
- [x] Nach einer Verdichtung oder einem Modellwechsel zeigt der Knopf keinen alten Wert als aktuell.
  - Prüfung: critical · Unit-Test
- [ ] Der Wert ändert sich, ohne dass der Kopf springt. Vorlesen nennt Prozent, „ca.“ und Stufe. Das Ziel bleibt mindestens 44 px groß.
  - Prüfung: standard · E2E

## Comments

- 27.12.2026, Feedback: Der Nutzer bestätigt am iPhone, dass das Blatt richtig sitzt (230). Zu entscheiden: 134 sieht vor, den belegten Kontext unter „Mehr“ zu legen und im Kopf höchstens zwei Aktionen zu zeigen. Der Nutzer will den Füllstand ausdrücklich im Knopf. Vorschlag: Der Knopf für „Mehr“ ist selbst der Kreis. Ebenso zu entscheiden: Gilt die geänderte Regel zu D40 auch am Rechner? Annahme: ja, mit demselben „ca.“.
- 27.12.2026, Projektleitung: Angenommen, nach 143. Entschieden nach dem ausdrücklichen Wunsch des Nutzers: Am Handy zeigt auch eine Schätzung den Füllstand, mit „ca.“ oder „≈“ (Ausnahme zu D40, S-47; dort vermerken). Der Knopf für „Mehr“ ist selbst der Kreis, 134 übernimmt ihn. Am Rechner bleibt D40 vorerst, wie es ist.
- 27.12.2026, Umsetzung: Gebaut.
  - **Knopf:** Bogen und Zahl, bei einem berechneten Wert „≈ 23 %“. Neben einem Pull Request und unter 360 px bleibt der Bogen allein.
  - **Stufen ohne Farbe:** ab 85 % ein Punkt im Kreis („Wird voll“), ab 95 % ein Ausrufezeichen („Fast voll“).
  - **Noch nichts gemessen:** gestrichelter Kreis und „–“. Zuletzt bekannt: dünner Bogen, im Blatt „Zuletzt bekannt“.
  - **Verdichtung und Modellwechsel:** Danach steht wieder „–“, bis der nächste Wert kommt.
  - **Kopf:** im Browser gemessen, Titel und Knopf sind in allen sechs Zuständen gleich groß und am selben Ort, bei 390 und 320 px. Einen eigenen E2E-Fall gibt es dafür nicht.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `f055a72546` (https://github.com/MichaelKayos/Minimap/actions/runs/52039077735). Offen: die Ablesbarkeit neben einem Pull Request am iPhone und der E2E-Fall, dass der Kopf nicht springt; das ist nur im Browser gemessen.
