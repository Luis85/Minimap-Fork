---
stage: verify
---

# 205: Code und Nachrichten am Handy überall kopieren

**What to build:** Im Chatverlauf auf dem Handy lässt sich jeder Codeblock und jede Nachricht mit einem Tipper kopieren, Nachrichten als Markdown.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-007 · ergänzt 28 („Antworten und Codeblöcke lassen sich kopieren“)

## Anlass

Vom Nutzer am 26.12.2026: „ich kann im remote control keine codefences im chatverlauf kopieren, ich muss auch code und markdown etc. einfach kopieren können“

**Nutzen:** Prompts, Befehle und Texte aus einem Chat gehen ohne mühsames Markieren in einen anderen Chat oder eine andere App.

## Befund

**Belegt (im Code gelesen, Stand `861968f205`):** Kopierknöpfe gibt es, aber nur an der letzten Antwort vor der nächsten Nachricht des Nutzers.

- `src/renderer/src/phone/chat/chat-rows.ts:25` setzt `closes` nur für die letzte Nachricht des Agenten in einem Auftrag und nicht, solange er läuft oder eine Anfrage offen ist.
- `ChatHistory.vue:97` gibt das als `copyable` weiter. Daran hängen beide Knöpfe: der am Codeblock (`MessageText.vue:24`) und „Antwort kopieren“ (`ChatMessage.vue:39`).
- Ohne Knopf bleiben damit Zwischenantworten, auf die noch ein Werkzeug oder eine weitere Antwort folgt, und beim Warten auf eine Freigabe auch die jüngste Antwort.
- Eigene Nachrichten stehen als reiner Text ohne Knopf da. Auch Unterhaltungen der Inbox (`InboxThread.vue:46`) und die Beschreibung eines Pull Requests (`PullOverview.vue:39`) setzen `copyable` nicht.
- „Antwort kopieren“ kopiert schon heute das Markdown der Nachricht, der Knopf am Block nur den Code.

**Vermutet:**

- Der Nutzer traf Codeblöcke ohne Knopf. Ebenso möglich: Der Knopf war da, und das Kopieren schlug fehl. `copyText()` in `src/renderer/src/phone/clipboard.ts` braucht `navigator.clipboard`, das Browser nur über eine sichere Verbindung anbieten; sonst meldet der Knopf einen Fehler. Zuerst am iPhone prüfen.
- Ob sich Text durch langes Drücken markieren lässt, ist am Gerät nicht geprüft.

## Abnahmekriterien

- [x] Jeder fertige Codeblock im Verlauf hat einen Kopierknopf, auch in Zwischenantworten, während der Agent weiterarbeitet und während eine Anfrage offen ist. Kopiert wird nur der Code, mit Zeilenumbrüchen und Einrückung.
  - Prüfung: standard · Komponententest je Fall · manual
- [x] Jede fertige Nachricht lässt sich im Ganzen kopieren, die des Agenten als Markdown, die eigene im Wortlaut.
  - Prüfung: standard · Komponententest · manual
- [x] Dasselbe gilt für Unterhaltungen der Inbox und die Beschreibung eines Pull Requests.
  - Prüfung: standard · Komponententest · manual
- [x] Solange ein Text noch wächst, springt der Verlauf durch die Knöpfe nicht, und kein Knopf kopiert einen halben Codeblock.
  - Prüfung: standard · Komponententest · manual
- [ ] Der Knopf meldet „Kopiert“ nur, wenn es gelang. Lässt der Browser es nicht zu, sagt er das, und der Text lässt sich markieren und von Hand kopieren.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [ ] Am iPhone vom Homescreen und in Safari kommt ein mehrzeiliger Codeblock unverändert in einer anderen App an.
  - Prüfung: review · am Gerät · manual
- [x] Bei 390 und 320 px misst jedes Ziel mindestens 44 px, die Knöpfe verdecken keinen Code, und kurze Zwischenantworten werden nicht deutlich höher.
  - Prüfung: review · Bilder der Handyseite · manual

## Comments

- 26.12.2026, Feedback: Annahme: „markdown etc.“ meint ganze Nachrichten mit ihrer Formatierung als Markdown. Ausgaben von Werkzeugen gehören nicht dazu; „Abzweigen“ bleibt nur an der abschließenden Antwort.
- 26.12.2026, Projektleitung: angenommen, samt Annahme. Ob das Kopieren am iPhone selbst scheitert, prüft der Nutzer; der Bau wartet nicht darauf.
- 26.12.2026, Umsetzung: Gebaut. Jeder fertige Codeblock hat einen Knopf in einer eigenen Spalte neben dem Code; an einer wachsenden Antwort nur die Blöcke, hinter denen es weitergeht. Jede fertige Nachricht hat ein Kopierzeichen, eigene links neben dem Text; an der abschließenden Antwort bleibt „Antwort kopieren“. Dasselbe gilt für Inbox und Beschreibung eines Pull Requests. Scheitert es, steht „Kopieren fehlgeschlagen“ kurz sichtbar am Knopf, auch am Rechner. Gemessen bei 390 und 320 px: Ziele 44 × 44 px, eine einzeilige Zwischenantwort ist 47 px hoch. Offen: iPhone.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `5fe98d415e` ([Lauf 51973853913](https://github.com/MichaelKayos/Minimap/actions/runs/51973853913)) mit Unit-Tests und E2E unter Linux. Offen von Hand: iPhone vom Homescreen und in Safari.
