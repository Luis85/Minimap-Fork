# 233: Ein Ereignis steht im Verlauf wie ein Werkzeugaufruf

**What to build:** Weckt ein abonniertes Ereignis den Chat, steht im Verlauf eine schmale Zeile „Ereignis empfangen“ wie bei einem Werkzeugaufruf statt einer Nachricht, die aussieht, als hätte der Nutzer sie geschrieben.

**Type:** task

**Status:** resolved

Meldung: FB-037 · Verwandt: 138 (Ereignisse abonnieren), 139 (Wecken nach Zeit), 142 (neue Ereignisse), 124 (Wecken bei einer Datei), 134 (Chat nach dem Zielbild)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Wenn den Chat ein Event erreicht auf das er subscribed ist, soll es wie ein toolaufruf wirken. Vielleicht ein teext wie Ereignis Empfangen oder so.“

**Nutzen:** Man sieht sofort, was man selbst geschrieben hat und was von allein kam, und der Verlauf bleibt ruhig.

## Befund

**Belegt** (nur gelesen):

- `wakes.ts` setzt den Text der Weckung zusammen und schickt ihn als gewöhnlichen Auftrag (`starter(item, prompt)`).
- `chat-history.ts` macht aus dem Text jedes Auftrags eine Nachricht mit `role: 'user'`. Einen Hinweis, dass Minimap ihn schrieb, gibt es im Verlauf nicht.
- Für Werkzeuge gibt es schon eine schmale Zeile, die sich aufklappen lässt (`ReadingTools.vue`).

## Abnahmekriterien

- [ ] Eine Weckung durch ein Ereignis steht als Zeile „Ereignis empfangen“ (englisch „Event received“) da, in Form und Ruhe wie ein Werkzeugaufruf, mit eigenem Zeichen und dem Namen des Ereignisses, etwa „Prüfungen fertig · #372“.
  - Prüfung: review · Komponententest und Bilder bei 390 und 320 px · Nutzer
- [x] Mehrere Ereignisse in einer Weckung ergeben eine Zeile mit Anzahl. Aufgeklappt steht jedes einzeln da, dazu der genaue Text, den der Agent bekam.
  - Prüfung: standard · Komponententest
- [x] Wecken durch Datei, Uhrzeit und Wiedervorlage sieht ebenso aus und nennt seinen Anlass, etwa „Täglich geweckt“ oder „Wiedervorlage“.
  - Prüfung: standard · Komponententest je Art
- [x] Ob ein Auftrag eine Weckung war, merkt sich der Rechner am Auftrag und liest es nicht aus dem Text. Schreibt der Nutzer oder ein Agent denselben Text, bleibt es eine gewöhnliche Nachricht.
  - Prüfung: critical · Unit-Test
- [x] Die Zeile übersteht Neuladen und Neustart. Weckungen von früher ohne dieses Merkmal bleiben gewöhnliche Nachrichten.
  - Prüfung: standard · Unit-Test
- [x] Der Agent bekommt denselben Text wie bisher. Rechte, Grenzen und die Kennzeichnung von Angaben von außen (138) ändern sich nicht.
  - Prüfung: critical · vorhandene Tests
- [ ] Antwort, Daumen, Kopieren und Abzweigen gehen nach einer Weckung wie nach einer eigenen Nachricht.
  - Prüfung: standard · Komponententest
- [ ] Vorleser hören, dass ein Ereignis den Chat weckte, nicht „Du“ oder den Namen des Nutzers.
  - Prüfung: review · Komponententest · manual

## Comments

- 27.12.2026, Feedback: Annahmen: Der Wunsch gilt für jedes Wecken, nicht nur für Abos. Der Verlauf am Rechner sollte dieselbe Zeile zeigen; ist das zu groß, genügt zuerst das Handy.
- 27.12.2026, Projektleitung: Angenommen, vor 133. Zuerst das Handy; der Verlauf am Rechner darf folgen.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `b0d2c70f12` (https://github.com/MichaelKayos/Minimap/actions/runs/52027134511). Offen: das Aussehen und das Vorlesen am iPhone, und dass Antwort, Daumen und Abzweigen nach einer Weckung gehen, hat keinen eigenen Test. Am Rechner steht die Weckung noch wie eine Nachricht.
- 27.12.2026, Projektleitung: Der Nutzer hat `b0d2c70f12` am Handy angesehen: „passt alles“. Vorlesen und die Knöpfe nach einer Weckung hat er nicht eigens genannt.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen. Bewusst ungeprüft geblieben: Vorlesen am iPhone, die Knöpfe nach einer Weckung ohne eigenen Test, und am Rechner steht die Weckung noch wie eine Nachricht.
