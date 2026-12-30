---
stage: verify
---

# 235: Freigaben sagen in einem Satz, worum es geht, und sehen ruhig aus

**What to build:** Eine Freigabe ist ein zusammenhängender Kasten: oben die Bitte des Agenten als verständlicher Satz, darunter bei Bedarf das Genaue, direkt daran die Knöpfe.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-039 · Verwandt: 28, 44, 56 (Freigaben ohne Springen), 27 und 57 („Alles erlauben“), 138 (Ereignisse abonnieren), 231 und 232 (Gestaltung A 1), 134 (Chat nach dem Zielbild)

Plan: ändert das Zielbild (#386), Ansicht Freigabe

## Anlass

Der Nutzer am 27.12.2026 zu einem Bildschirmfoto einer Freigabe: „die freigaben sehen immer noch nicht gut aus“.

**Nutzen:** Man versteht unterwegs in einem Blick, was man erlaubt, und entscheidet sicher.

## Befund

**Am Bild zu sehen und im Code belegt** (`RequestCard.vue`, `AskCard.vue`, `DecisionDock.vue`, `ApproveButton.vue`):

1. **Technischer Text statt eines Satzes.** Bei einem Abo steht `pull-requests.checks-finished {"number":"369"}` in Festbreitenschrift da; `wake-subscribe.ts` setzt Ereignisnamen und JSON zusammen.
2. **Die Frage und die Knöpfe gehören optisch nicht zusammen.** Der Kasten steht im Verlauf, die Knöpfe mit Abstand am unteren Rand.
3. **Viele schwere Flächen.** Ein bräunlicher Kasten mit Rand, darunter zwei große Knöpfe, einer davon geteilt und kräftig hellblau.
4. **Der geteilte Knopf erklärt sich nicht.** Hinter dem Pfeil liegen sehr verschiedene Dinge: für die Session erlauben, alles erlauben, den Lauf anhalten.
5. **Dieselbe Sache steht doppelt da:** als „1 tool · chat subscribe“ und als Kasten.

**Vermutet:** Welcher dieser Punkte den Nutzer am meisten stört, ist nicht gesagt; das klärt der Entwurf.

## Abnahmekriterien

- [x] Vor dem Bau sieht der Nutzer am Handy mindestens zwei Entwürfe, je mit Befehl, Dateiänderung, Werkzeug, Zweig, Abo und langem Inhalt, und wählt.
  - Prüfung: review · Clickdummy · Nutzer
- [x] Jede Art von Freigabe beginnt mit einem Satz in der Sprache der App, etwa „Diesen Chat wecken, wenn die Prüfungen von #369 fertig sind?“. JSON und interne Namen stehen nie an erster Stelle.
  - Prüfung: standard · Unit-Test je Art
- [x] Das Genaue bleibt vollständig erreichbar: Ein Befehl und eine Dateiänderung stehen ganz da und sind vor dem Erlauben zu sehen, nicht nur hinter einem Tipp.
  - Prüfung: critical · Komponententest
- [x] Texte vom Agenten oder von außen sind als solche zu erkennen und können den Satz von Minimap nicht nachahmen.
  - Prüfung: critical · Unit- und Komponententest
- [x] Der Knopf nennt, wie lange die Erlaubnis gilt. Der weitergehende Weg ist nie der auffälligere, und „Lauf anhalten“ steht getrennt von dem, was mehr erlaubt.
  - Prüfung: critical · Komponententest
- [ ] Frage und Knöpfe sind auch bei langem Inhalt als ein Vorgang zu erkennen; die Knöpfe bleiben erreichbar, ohne zu rollen.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer
- [x] Der wartende Werkzeugaufruf steht nicht zusätzlich als eigene Zeile über der Freigabe.
  - Prüfung: standard · Komponententest
- [x] Der Schutz vor versehentlichen Tippern, der ruhige Rand bei mehreren Freigaben (56) und die Rückfrage vor „Alles erlauben“ bleiben.
  - Prüfung: critical · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Annahme: Gemeint sind alle Freigaben, nicht nur die für Ereignisse. Der Satz für das Abo (Punkt 1) ist klein und könnte vorab kommen. Das Bild liegt nicht im Repository.
- 27.12.2026, Projektleitung: Angenommen. Der verständliche Satz beim Abo kommt vorab mit 233. Für die Gestaltung zuerst ein Clickdummy mit zwei bis drei Entwürfen in der Art von A 1, dann wählt der Nutzer; gebaut wird mit 134.
- 27.12.2026, Umsetzung: Der Satz statt Ereignisname und JSON ist mit 233 gebaut. Der Clickdummy liegt unter `prototype/freigaben/` mit drei Entwürfen (A Kasten, B Verlauf, C Zeilen) und allen Arten von Freigaben. Die Wahl des Nutzers steht aus, bis 144 ihn am Handy zeigt.
- 27.12.2026, Projektleitung: Der Nutzer hat `b0d2c70f12` am Handy angesehen: „passt alles“. Das betrifft nur den Satz beim Abo; der Clickdummy steht noch aus.
- 27.12.2026, Projektleitung: **Entschieden.** Der Nutzer hat den Clickdummy am iPhone in Remote Control geöffnet und gewählt: Entwurf **C**. Der Kasten steht am Platz des Eingabefelds, jede Antwort steht offen als Zeile da, nichts liegt hinter drei Punkten. Bauen mit 134.
- 27.12.2026, Umsetzung: Örtlich gebaut, noch nicht gepusht, die CI ist nicht gelaufen; Kriterien hake ich danach an. Entwurf C:
  - Der Kasten steht am Platz des Eingabefelds: Satz, das Genaue, dann jede Antwort als Zeile. „Lauf anhalten“ steht abgesetzt darunter. Der Satz je Art hat einen Unit-Test (`ask-words.node.test.ts`).
  - Befehl und Dateiänderung stehen ohne Tipp da. Langes rollt im Kasten und nennt „noch n Zeilen“; die Antworten bleiben dabei sichtbar. Wer nicht rollt, kann also zustimmen, ohne das Ende gesehen zu haben.
  - Texte des Agenten tragen bei einem Zweig „Text des Agenten“. Namen im Satz verlieren Anführungszeichen, Umbrüche und unsichtbare Zeichen und werden gekürzt.
  - Dauer: „Einmal erlauben“, bei Ereignissen „Für diesen Chat erlauben“, bei Berichten „Für dieses Projekt erlauben“.
  - Der Rechner nennt dem Handy jetzt den wartenden Aufruf (`waits`), das Handy lässt ihn im Verlauf weg.
  - Rückfragen mit Auswahl bleiben als Karte im Verlauf, mit dem Eingabefeld für eine eigene Antwort, nur ruhiger gestaltet.
  - Angesehen in Chromium bei 390, 320 und 844 px mit sieben Beispielen: Alle Antworten sind sichtbar und mindestens 44 px hoch. Bei 320 px und quer bleibt neben einem langen Kasten vom Verlauf fast nichts übrig. Am iPhone nicht geprüft.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 5, 7, 8 belegt. Offen: 4: Test, dass Text des Agenten am Handy als solcher gekennzeichnet ist. 6: Nutzer.
- 28.12.2026, Umsetzung: Fehlende Tests ergänzt (`Approvals.test.ts`): Ein nachgeahmter Satz des Agenten steht beim Zweig unter „Text des Agenten“, bei einem Befehl Zeichen für Zeichen im Kasten. Als Name im Satz steht er in Anführungszeichen, einzeilig, gekürzt und ohne eigene Anführungszeichen (4). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 4. Der Rest braucht das iPhone oder VoiceOver.
