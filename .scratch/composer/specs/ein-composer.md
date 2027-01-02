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

**In Ruhe** ist er eine Kapsel mit Plus, Text und Senden; darüber stehen Zähler für den Kontext. Mit dem Fokus öffnet er sich und hat drei Zeilen: Kontext, Text, Einstellungen (remote-control/351). „Ansicht teilen“ steht in der ersten. Ist die Bildschirmtastatur offen, tritt die Reihe zurück, damit fünf Zeilen Verlauf lesbar bleiben. Am Rechner bleibt er offen, sobald etwas dasteht.

**Das Plus öffnet das Kontextmenü**, überall dasselbe:

1. Projektsuche
2. Schnellaktionen zur Lage
3. Mitgeben: Datei vom Gerät
4. Auftrag: worum es geht, Ergebnis, Angaben
5. Vorgehen: nachfragen, erst planen, Skills
6. Der Wortlaut, der hinausgeht

## Was am Chat hängt

Über dem Feld steht eine Reihe: zuerst immer der Kontext, danach Entscheidungen, Clickdummys, Änderungen, Tickets, Dateien, Dokumente, Chats, Lieferungen, Arbeitsstände und Zweige, jeweils nur, was es gibt. Die Knöpfe zeigen nur Zeichen und Anzahl, „Kontext“ einen Ring, der sich füllt (Nutzer, 2. Januar 2027); das Wort steht im Tooltip, für Vorleser und als Überschrift. Ein Klick öffnet direkt darüber das Feld dieser Art. Der Knopf bleibt markiert, die Überschrift trägt dasselbe Zeichen und Wort; ein anderer Knopf wechselt, derselbe schließt. Aus „Änderungen“ entsteht eine Lieferung, „Kontext“ zeigt den Füllstand und macht Platz. Der Kreis im Kopf am Handy und die Anzeige im Composer am Rechner entfallen dafür (Nutzer, 2. Januar 2027).

## Entscheidungen und Clickdummys

Beide erscheinen als Karte im Verlauf, in der Reihe über dem Feld und in der Projektsuche. Geschrieben wird immer im Composer.

| | Entscheidung | Clickdummy |
| --- | --- | --- |
| Heute | Karte nur im Chat am Rechner (`NativeInteractionCard.vue`) mit eigener Ansicht „Entscheidungen“ | im Studio; der Weg in den Chat ist design-studio/23, noch nicht gebaut |
| In der Karte | wählen, Antwort senden, ablehnen | ansehen, abnehmen |
| Im Composer | „Eigene Antwort“ und „Rückfrage“ belegen das Feld; der angefangene Text kommt danach zurück | „Markieren“ macht aus einem Tipp eine nummerierte Rückmeldung, die mit der nächsten Nachricht geht |
| Danach | eine Zeile mit dem Ergebnis | die nächste Fassung als eigene Karte |
| Aus dem Plus | „Interaktiv darstellen“ | „Clickdummy bauen“ |

Zustand und Rechte bleiben, wo sie heute sind: im Store der Interaktionen und im Studio. Der Verlauf zeigt sie nur. Eine offene Entscheidung macht den Chat zu „braucht dich“.

## Ein Ziel, nichts geht verloren

Eine Nachricht geht in den Chat, oder sie hat genau ein anderes Ziel: eigene Antwort, Rückfrage oder Abzweig. Ein neues Ziel ersetzt das alte. Der Entwurf liegt solange beiseite und gehört zum Chat, nicht zum Fenster; was zum Ziel getippt wurde, bleibt beim Abbrechen stehen. „Zurücknehmen“ ist die volle Umkehr von „Senden“, mit Dateien, Rückmeldungen und dem Stand der Karte.

Am Handy schließt das Schreiben ein offenes Feld der Reihe, weil es dort den Verlauf verdeckt (Vorschlag aus der dritten Durchsicht).

## Was vom Handy kommt

Abgeglichen mit `composer-places.ts`, den Leisten unter `phone/components/sessions/` und `phone/components/chat/` am 2. Januar 2027:

| Am Handy heute | Im gemeinsamen Composer | Stand |
| --- | --- | --- |
| Daumen und „Bring mich auf Stand“ (206, 220) | unter der neuesten Antwort, abgesetzt, weil sie sofort senden | im Entwurf |
| „Unterbrechen“ auf dem Platz von „Senden“ | überall, bis Text dasteht | im Entwurf |
| Wartende Nachrichten, zurücknehmen (64), sofort hinein (450) | im Verlauf unter „Arbeitet“ | im Entwurf |
| Abzweigen ab einer Antwort | an jeder Antwort; die Zweige stehen in der Reihe | im Entwurf |
| An eine laufende Session schreiben (269) | „An“ als erste Wahl: neuer Chat, Terminal oder ein Chat | im Entwurf |
| Freigabe beantworten, eigene Antwort | über dem Feld, auch am Rechner | im Entwurf |
| „PR erstellen“ mit Zahl der Dateien (212, 277) | unter „Änderungen“ | im Entwurf |
| Verknüpfungen öffnen und lösen (238) | in der Reihe | im Entwurf |
| Aus der Zwischenablage einfügen (243) | im Plus, am Handy | im Entwurf |
| Einträge aus Minimap (246), Ansicht teilen (353) | Projektsuche, Schalter in der ersten Zeile | im Entwurf |
| Eigener Platzhalter je Lage | „Nachricht nachreichen“, „Eigene Antwort“, „Gedanke“ | im Entwurf |
| Empfänger in der Inbox, Agenten als Empfänger | „An“ nimmt sie auf | offen, 06 |
| Fragen mit mehreren Möglichkeiten | wie die Freigabe | offen, 06 |
| Verfallene Nachrichten (157), festhängende (244) | im Verlauf und über dem Feld | offen, 09 |
| Terminaltasten | nur am Ort „Terminal“ am Handy | offen, 06 |
| Weg zur Mindmap (340) | bei „Zweige“ | offen, 06 |
| Grenze von 4.000 Zeichen und Zähler | am Handy | offen, 06 |

## Was die Methoden werden

| Methode | In der Oberfläche | Vorgabe |
| --- | --- | --- |
| Kontext geben | Suche, Schalter „Ansicht teilen“ | anfangs aus, das Gerät merkt sich die Wahl (remote-control/353) |
| Ziel und Form nennen | „Worum geht es“, „Ergebnis“ | offen; eine Wahl setzt die übliche Form |
| Erfolg beschreiben | „Fertig, wenn“ | steht bei „Etwas bauen“ bereit |
| Grenzen setzen | „Soll so bleiben“ | nur auf Wunsch |
| Beispiel zeigen | „Beispiel“ | nur auf Wunsch |
| Erst fragen | „Bei Unklarem nachfragen“ | an |
| Erst planen | „Erst planen“ | nur bei „Etwas bauen“ |
| Kontext sauber halten | „Platz schaffen“, „In neuem Chat fortsetzen“ | bei „Kontext“ |

## Regeln

- **Nichts Verstecktes:** Jeder Zusatz steht im Wortlaut da, vor und nach dem Senden.
- **Nichts sendet von selbst:** Vorschläge und Schnellaktionen füllen nur das Feld. Nur die Daumen und „Bring mich auf Stand“ senden sofort; sie stehen abgesetzt.
- **Rechte ändert nur der Nutzer:** Verlangt ein Auftrag eine Änderung und der Agent darf nur lesen, steht der Weg daneben.
- **Ein Auftrag gilt für eine Nachricht.** Danach beginnt das Feld wieder mit den Vorgaben.
- **Leere Angaben gehen nicht mit.**
- **Nichts rutscht weg:** Der Composer öffnet beim Schreiben und schließt erst nach dem Loslassen. Ein Tipp trifft, worauf er zielt.
- **Der Verlauf bleibt am Ende,** wenn ein Chat aufgeht, man schreibt oder Composer und Tastatur wachsen. Wer weiter oben liest, bleibt dort.
- **Der Ordner steht nicht im Feld,** sobald der Chat läuft.
- **Was gewählt ist, bleibt sichtbar,** auch in Ruhe.
- **Eigene Wahl geht vor:** Eine andere Auftragsart überschreibt weder Ausgefülltes noch ein selbst gewähltes Ergebnis.
- **Ein Ticket steht einmal da:** Das erste im neuen Chat ist seine Zuordnung.

## Der Verlauf

Ein Zeilenmodell und eine Komponente ([Verlauf.vue](../../sessions/prototype/neuer-chat/Verlauf.vue)): eigene Nachricht, Antwort, Arbeit, Ereignis, Stand. Unter Antworten stehen Kopieren, Zitieren und Abzweigen, unter der neuesten dazu die Daumen. Passt eine Antwort nicht ins Bild, führt dort ein Knopf an ihren Anfang; ist das Ende nicht zu sehen, führt einer über dem Composer dorthin. Unter eigenen Nachrichten stehen Kopieren, „Ins Feld übernehmen“ und Abzweigen; dort steht der Text danach zum Ändern im Feld. Das Gerät ändert nur Größen und ob die Knöpfe immer zu sehen sind. Was nur ein Gerät kann, etwa Belegsprünge am Rechner, kommt als Einschub dazu.

## Offene Fragen

1. **Nutzer:** Füllen Schnellaktionen nur das Feld? Empfehlung: ja. Die heutigen in der rechten Seitenleiste senden sofort und würden sich angleichen.
2. **Architekt:** Wo liegt die gemeinsame Komponente, und wer übersetzt beide Verläufe in ein Zeilenmodell? Das Handy bekommt seinen Verlauf fertig vom Rechner.
3. **Nutzer:** Soll „Etwas bauen“ gleich „Mit Freigabe“ vorschlagen? Empfehlung: nein, der Hinweis „Der Agent darf nur lesen“ mit Knopf genügt; Rechte ändert nur der Nutzer.
4. **Nutzer:** Heißt „Skill“ in der Oberfläche „Anleitung“? Empfehlung: offen, denn Anbieter, Dateien und Hilfen im Netz sagen „Skill“.

Beantwortet: Inbox und Lieferungen ziehen später um (Product Manager, 2. Januar 2027).

## Tickets

- [05 · Entwurf](../issues/05-entwurf-ein-composer-ein-verlauf.md)
- [06 · Ein Composer nach Gerät, Ort und Umfeld](../issues/06-ein-composer-nach-geraet-ort-und-umfeld.md)
- [07 · Kontextmenü am Plus](../issues/07-kontextmenue-am-plus.md)
- [08 · Auftrag und Vorgehen](../issues/08-auftrag-und-vorgehen.md)
- [09 · Ein Verlauf für beide Geräte](../issues/09-ein-verlauf-fuer-beide-geraete.md)
- [10 · Kontext im Chat verwalten](../issues/10-kontext-im-chat-verwalten.md)
- [11 · Einfache Wörter](../issues/11-einfache-woerter.md)
- [12 · Entscheidungen im gemeinsamen Verlauf](../issues/12-entscheidungen-im-gemeinsamen-verlauf.md)
- [13 · Clickdummys im Chat](../issues/13-clickdummys-im-chat.md)
