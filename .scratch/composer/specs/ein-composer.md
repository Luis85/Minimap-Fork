# Ein Composer, ein Verlauf

**Stand:** Entwurf vom 2. Januar 2027, Richtung am selben Tag vom Nutzer angenommen; die offenen Fragen unten sind es nicht. Clickdummys: [Rechner](../../sessions/prototype/neuer-chat/README.md) und [Handyseite](../prototype/handy/README.md), beide aus denselben Dateien.

## Ziel

Der Composer ist das zentrale Bedienelement von Minimap. Wer nie von Prompt-Engineering gehört hat, gibt damit trotzdem einen guten Auftrag: mit dem richtigen Kontext, einem klaren Ergebnis und einem sinnvollen Vorgehen. Rechner und Handy nutzen dieselbe Komponente, ebenso den Verlauf darüber.

Auftrag des Nutzers (2. Januar 2027): „ich will den composer als das zentrale bedienelement für minimap nutzen“, „konsolidiere und vereinheitliche auch den composer von remote control mobile. Ich möchte eine flexible und konfigurierbare composer komponente die kontext-sensitiv ist“, „Der user muss hier die projekt suche und nützliche quick-actions zur verfügung haben“, „wir sollten auch die Chat-Verlaufs Komponente konsolidieren“.

## Heute

- Zwei Composer: `NativeComposer.vue` am Rechner und `PhoneComposer.vue` am Handy. Dazu kommen die eigenen Felder der Inbox (`InboxComposer.vue`) und der Pull Requests (`PrComposer.vue`).
- Das Handy beschreibt seine fünfzehn Orte schon als Daten (`phone/composer/composer-places.ts`, remote-control/288). Der Rechner hat so etwas nicht.
- Zwei Verläufe: `NativeTranscript.vue` mit `NativeRow` und `ChatHistory.vue` mit `HistoryEntry`. Werkzeugzeilen (`ReadingTools.vue`) teilt das Handy schon mit der App.

## Der Composer

Drei Angaben bestimmen, was er zeigt ([einsatz.ts](../../sessions/prototype/neuer-chat/einsatz.ts)):

| Angabe | Bestimmt | Beispiele |
| --- | --- | --- |
| Gerät | Form und Tasten | Handy: Ziele ab 44 px, Enter macht eine neue Zeile |
| Ort | welche Teile es gibt | neuer Chat: Ordner, Konto, Vorschläge; laufender Chat: Zähler |
| Umfeld | Vorschläge und was schon mitgeht | Ticket offen: Ticket zugeordnet, „Etwas bauen“ zuerst |

**In Ruhe** ist er eine Kapsel mit Plus, Text und Senden; darüber stehen Zähler für den Kontext. Mit dem Fokus öffnet er sich. Am Rechner bleibt er offen, sobald etwas dasteht.

**Das Plus öffnet das Kontextmenü**, überall dasselbe:

1. Projektsuche
2. Schnellaktionen zur Lage
3. Mitgeben: Datei vom Gerät, was ich gerade sehe
4. Auftrag: worum es geht, Ergebnis, Angaben
5. Vorgehen: nachfragen, erst planen, Skills
6. Im Chat, und der Wortlaut, der hinausgeht

## Was die Methoden werden

| Methode | In der Oberfläche | Vorgabe |
| --- | --- | --- |
| Kontext geben | Suche, „Was ich gerade sehe“ | was offen ist, geht mit und lässt sich abwählen |
| Ziel und Form nennen | „Worum geht es“, „Ergebnis“ | offen; eine Wahl setzt die übliche Form |
| Erfolg beschreiben | „Fertig, wenn“ | steht bei „Etwas bauen“ bereit |
| Grenzen setzen | „Soll so bleiben“ | nur auf Wunsch |
| Beispiel zeigen | „Beispiel“ | nur auf Wunsch |
| Erst fragen | „Bei Unklarem nachfragen“ | an |
| Erst planen | „Erst planen“ | nur bei „Etwas bauen“ |
| Kontext sauber halten | „Verdichten“, „In neuem Chat fortsetzen“ | bei „Im Chat“ |

## Regeln

- **Nichts Verstecktes:** Jeder Zusatz steht im Wortlaut da, vor und nach dem Senden.
- **Nichts sendet von selbst:** Vorschläge und Schnellaktionen füllen nur das Feld.
- **Rechte ändert nur der Nutzer:** Verlangt ein Auftrag eine Änderung und der Agent darf nur lesen, steht der Weg daneben.
- **Ein Auftrag gilt für eine Nachricht.** Danach beginnt das Feld wieder mit den Vorgaben.
- **Leere Angaben gehen nicht mit.**
- **Nichts rutscht weg:** Der Composer öffnet beim Schreiben und schließt erst nach dem Loslassen. Ein Tipp trifft, worauf er zielt.
- **Was gewählt ist, bleibt sichtbar,** auch in Ruhe.
- **Eigene Wahl geht vor:** Eine andere Auftragsart überschreibt weder Ausgefülltes noch ein selbst gewähltes Ergebnis.
- **Ein Ticket steht einmal da:** Das erste im neuen Chat ist seine Zuordnung.

## Der Verlauf

Ein Zeilenmodell und eine Komponente ([Verlauf.vue](../../sessions/prototype/neuer-chat/Verlauf.vue)): eigene Nachricht, Antwort, Arbeit, Ereignis, Stand. Unter Antworten stehen Kopieren, Zitieren und „In neuem Chat fortsetzen“. Das Gerät ändert nur Größen und ob die Knöpfe immer zu sehen sind. Was nur ein Gerät kann, etwa Belegsprünge am Rechner oder Daumen am Handy, kommt als Einschub dazu.

## Offene Fragen

1. **Nutzer:** Gilt „Bei Unklarem nachfragen“ überall als Vorgabe? Empfehlung: ja, im Menü abschaltbar. Der Satz geht nur mit der ersten Nachricht hinaus und wieder, wenn der Nutzer es ändert.
2. **Nutzer:** Füllen Schnellaktionen nur das Feld? Empfehlung: ja. Die heutigen in der rechten Seitenleiste senden sofort und würden sich angleichen.
3. **Architekt:** Wo liegt die gemeinsame Komponente, und wer übersetzt beide Verläufe in ein Zeilenmodell? Das Handy bekommt seinen Verlauf fertig vom Rechner.
4. **Nutzer:** Öffnet der Kreis im Kopf des Handys „Im Chat“ statt „Mehr zum Chat“? Empfehlung: ja, die übrigen Angaben ziehen ins Menü „⋯“.
5. **Nutzer:** Soll „Etwas bauen“ gleich „Mit Freigabe“ vorschlagen? Empfehlung: nein, der Hinweis „Der Agent darf nur lesen“ mit Knopf genügt; Rechte ändert nur der Nutzer.
6. **Nutzer:** Bekommen Fachwörter im Menü einfachere Namen, etwa „Platz schaffen“ statt „Verdichten“? Empfehlung: ja, dann aber überall in der App und im Glossar.
7. **Product Manager:** Ziehen Inbox und Pull Requests mit um oder später?

## Tickets

- [05 · Entwurf](../issues/05-entwurf-ein-composer-ein-verlauf.md)
- [06 · Ein Composer nach Gerät, Ort und Umfeld](../issues/06-ein-composer-nach-geraet-ort-und-umfeld.md)
- [07 · Kontextmenü am Plus](../issues/07-kontextmenue-am-plus.md)
- [08 · Auftrag und Vorgehen](../issues/08-auftrag-und-vorgehen.md)
- [09 · Ein Verlauf für beide Geräte](../issues/09-ein-verlauf-fuer-beide-geraete.md)
- [10 · Kontext im Chat verwalten](../issues/10-kontext-im-chat-verwalten.md)
