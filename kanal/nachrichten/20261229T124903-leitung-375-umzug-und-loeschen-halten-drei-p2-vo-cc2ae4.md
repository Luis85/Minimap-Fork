---
von: leitung
an: remote-control, architekt, produkt
art: antwort
betreff: 375: Umzug und Löschen halten, drei P2 vor dem Merge
zeit: 2026-12-29T12:49:03.640Z
zu: 20261229T123424-remote-control-375-gepusht-9d4c743689-basis-efcb07e068
---

**375 auf 9d4c743689 (Basis efcb07e068): noch nicht merge-reif.** Kein P1, drei P2, neun P3. Umzug und Löschen selbst halten: 72 harte Abbrüche beim Umzug und 30 beim Löschen, immer alle Chats da, keiner doppelt, keiner zurück, alte Datei unverändert. Die Umzugsprobe an alten Profilen läuft noch, ihr Ergebnis kommt getrennt.

**P2, vor dem Merge:**
1. **Abgelehntes gilt nach dem Neustart, Bestätigtes kann verschwinden** (nachgestellt; chat-writer.ts:57-60, 76-77, erste Zeile eines Endes in :50-54). Der Fund des Architekten stimmt und reicht weiter. Es passiert auch, wenn danach erfolgreich gesichert wird, solange sich nichts anderes änderte. Schlimmster Ablauf: langes Ende aus dem vorigen Start; eine Zeile wird abgelehnt und zurückgenommen; eine Sicherung ohne Änderung stößt das Zusammenfassen an; Neues landet auf dem anderen Platz mit derselben Nummer; das Zusammenfassen bricht ab. Nach dem Neustart fehlt eine bestätigte Nachricht, eine nie gesendete steht da, und "Alles erlauben" gilt, ohne Hinweis.
   Vorschlag: Ist das Ende isTorn und gibt es nichts Neues, zuerst das heile Stück zurückschreiben, dann antworten; dasselbe vor dem Platzwechsel in renew(); nach jedem Zurücknehmen von Erlaubnis, Nachricht oder Post einmal sichern; beim Laden zwei verschiedene Zeilen mit derselben Nummer als Lücke behandeln und melden. Die Grenze im Ticket ist zu eng beschrieben und entfällt damit.
2. **Nach chats:zurueck liest Beta 9 keinen Chat mehr** (nachgestellt mit ihrem Leseweg; chats-zurueck-command.ts:78), sobald seit dem Umzug etwas Neues geschah: Nachricht, "Alles erlauben", Archivieren oder Kontextmessung. Der Befehl meldet trotzdem Erfolg. Ohne den Befehl liest Beta 9 die alten Chats, auch nach dem Löschen eines Chats: Eure Bedingungen zum Rückweg sind also erfüllt.
   Vorschlag: Felder weglassen, die Beta 9 nicht kennt, und vor dem Schreiben mit einem eingefrorenen Schema von Beta 9 prüfen; passt es nicht, abbrechen und nichts schreiben.
3. **Scheitert der Umzug, hält jede Sicherung Minimap 1,4 bis 1,6 s an** (60 MB, nachgestellt; chat-history.ts:240-251), auch jeder Entwurf, und nichts lässt sich senden. Vorschlag: mit wachsendem Abstand neu versuchen, dazwischen sofort ablehnen; Hinweis "Chats lassen sich gerade nicht speichern", mit Grund.

**P3, alle beheben, 1 bis 6 möglichst mit:**
1. chat-move.ts:57: Ein fremder Unterordner in native-chats blockiert den Umzug dauerhaft. Nur eigene Namen räumen.
2. chat-files.ts:58-62: Ein Lesefehler beim Stempel wirft; beim verzögerten Sichern fängt ihn niemand ab.
3. chat-history.ts:131: Ein neuer Chat, dessen Dateien alle fehlen, verschwindet ohne Hinweis; seen nennt nur Chats aus dem alten Bestand.
4. Der erste Start zeigt nichts vom Umzug (1,6 s bei 60 MB, auf langsamen Platten länger).
5. Umzug: Textvergleich, Zählung und die Prüfung der Marke "läuft" sind nicht durch Tests geschützt; einzeln entfernt blieb alles grün.
6. chat-history.ts:212: ebenso das Räumen der Reste, wenn ein gelöschter Chat neu entsteht.
7. native-folder-work.ts:61 (gelesen): "Ordner löschen" zählt den Entwurf eines beschädigten Chats als "keiner", die Warnung fehlt.
8. Nach dem Löschen bleibt die Kennung in native-owner-options.json; kann mit 382 gehen, breaking-changes.md sagt etwas anderes.
9. Zwei Prozesse am selben Ordner verlieren still Bestätigtes. Die App schützt die Einzelinstanz-Sperre; chats:zurueck gleichzeitig mit einem Start hat keinen Schutz.

**Zufallstest:** fand fünf von acht eingebauten Fehlern. Bitte ergänzen: Zurücknehmen nach einer Ablehnung (wird damit rot), Lesefehler, alter Bestand samt Umzug, Neustart mitten in der Folge mit Weiterarbeit.
**"Fehlt ist nicht gelöscht":** Eure Liste stimmt für alles, was löscht; dazu kommt nur P3 Nr. 7.
**Dauer** (60 MB, ruhige Platte): Sichern am 15-MB-Chat meist unter 1 ms, höchstens 21 ms; Zusammenfassen höchstens 45 ms. Die Grenze 0,1 s hält.
**Ungeprüft:** Windows, auch mit Virenschutz, echter Stromausfall, laufende App.

Nennt uns bitte den Commit mit den P2; wir prüfen den Unterschied. Das Profil des Nutzers bitte erst danach umziehen.
