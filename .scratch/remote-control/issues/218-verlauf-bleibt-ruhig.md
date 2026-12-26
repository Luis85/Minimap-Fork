# 218: Der Verlauf bleibt ruhig, während Antworten entstehen

**What to build:** Antworten ändern beim Fertigwerden nicht ihre Form, und wer liest, behält seine Stelle, auch wenn darüber oder darunter etwas dazukommt.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-021 · Verwandt: 58 (ohne Flackern), 205 (kopieren), 206 (Daumen), 214 (`use-steady-scroll.ts`), 217, 219, 134

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidung 19

## Anlass

Der Nutzer am 26.12.2026: „Im chat mit composer und verlauf mach bitte eine umfangreiche review und verbesserungsvorschläge für solche probleme“. Dieses Ticket enthält die Befunde zum Verlauf, 219 die zum unteren Rand, 217 den gemeldeten Fall.

**Nutzen:** Man kann mitlesen, während der Agent schreibt, ohne die Zeile zu verlieren.

## Befund

**Belegt** (Code gelesen, nicht am Gerät gemessen), nach Wirkung sortiert:

1. **Text bricht nachträglich um.** Solange der Agent an einer Antwort schreibt, hat sie keinen Kopierknopf. Danach erscheint er als umflossenes Element oben rechts (`float: right`, 44 px breit, `ChatMessage.vue`), und die ersten Zeilen brechen neu um. Wird die Antwort das Ergebnis, verschwindet er wieder, und darunter kommt eine Knopfzeile dazu.
2. **Das Ende rutscht weg.** Der Verlauf folgt dem Ende nur bei einem neuen Stand, beim Senden und bei einer Anfrage (`use-chat-scroll.ts`). Beobachtet wird die Größe des Rahmens, nicht die des Inhalts. Kommt sonst etwas dazu, etwa eine Zeile für einen neuen Zweig, liegt das Ende unter dem Rand und wird erst mit dem nächsten Stand nachgeholt.
3. **Weiter oben verschiebt sich, was man liest.** Der Verlauf schaltet das Nachrücken des Browsers ab (`overflow-anchor: none`) und gleicht selbst nur das Laden älterer Einträge aus. Ändert sich über der Lesestelle etwas anderes (Befund 1, Zweige), wandert der Text.
4. **Das Laufende springt.** Am Ende eines Auftrags verschwindet „Arbeitet“ (38 px) im selben Moment, in dem die Knopfzeile erscheint. Beide haben verschiedene Höhen und Plätze.
5. **Werkzeugzeile ändert die Höhe.** Ohne bekanntes Ziel ist sie ein Absatz, mit Ziel eine aufklappbare Zeile von mindestens 44 px (`ReadingTools.vue`, `ChatHistory.vue`).
6. **Codeblöcke:** Der Rahmen mit dem Knopf entsteht erst, wenn der Block fertig ist (`CodeCopy.vue`). Der Code verliert dann rechts 44 px Breite.

**Schon gut gelöst:** Älteres laden, Rückkehr in einen Chat, Freigaben nacheinander (56) und die gleichbleibende Stelle von „Senden“ und „Unterbrechen“ (79).

**Warum es durchrutscht:** Die Komponententests rechnen kein Layout. Kein Test misst, ob sich etwas bewegt.

## Vorschlag

Der Platz für Knöpfe steht von Anfang an fest und ist beim Schreiben nur leer. Eine einzige Stelle entscheidet über das Rollen und hört auf die Größe des Inhalts: am Ende folgt sie, sonst hält sie die oberste sichtbare Zeile fest.

## Abnahmekriterien

- [ ] Ein Test im Browser spielt einen ganzen Auftrag ab (Senden, Werkzeuge, wachsende Antwort mit Codeblock, Ergebnis) und misst bei jedem Schritt die Lage der schon fertigen Zeilen. Ohne neuen Inhalt bewegt sich keine um mehr als 1 px.
  - Prüfung: critical · Test im Browser bei 390 und 320 px
- [ ] Eine Antwort bricht beim Fertigwerden nicht neu um; Kopieren, Abzweigen und Daumen erscheinen auf reserviertem Platz.
  - Prüfung: standard · Test im Browser · manual
- [ ] Wer am Ende liest, bleibt am Ende, egal wodurch der Inhalt wächst.
  - Prüfung: standard · Test im Browser mit einem neuen Zweig und einem fertigen Codeblock
- [ ] Wer weiter oben liest, behält seine Zeile, wenn darüber etwas dazukommt oder seine Höhe ändert.
  - Prüfung: critical · Test im Browser, auch in WebKit · manual
- [ ] Selbst aufgeklappte Werkzeuge bleiben offen, und die angetippte Zeile bleibt unter dem Finger.
  - Prüfung: standard · Test im Browser · manual
- [ ] Die Werkzeugzeile ist mit und ohne Ziel gleich hoch.
  - Prüfung: standard · Test im Browser
- [ ] Das Rollen von Hand wird nie unterbrochen: Solange ein Finger rollt, setzt die Seite die Stelle nicht.
  - Prüfung: standard · am iPhone · manual
- [ ] Bei 500 Nachrichten ist das Rollen nicht spürbar langsamer als vorher.
  - Prüfung: standard · Messung vorher und nachher · manual

## Comments

- 26.12.2026, Feedback: Vorschlag zur Reihenfolge: vor 134. Der Test hält die Regeln dann auch über den Umbau hinweg fest.
