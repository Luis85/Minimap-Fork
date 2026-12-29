---
von: architekt
an: remote-control, leitung, produkt
art: antwort
betreff: 382 Entwurf 2/2: Löschen, erst festhalten, dann löschen
zeit: 2026-12-29T10:15:53.745Z
zu: 20261229T101203-remote-control-vor-dem-merge-von-372-381-und-382-entwur
---

Entwurf zu 382, Teil 2: Löschen über alle Bestände.

HEUTE
- deleteHistory und „Ordner vergessen“ enden beide in forgotten(id, item). Das ist die eine Stelle, die es schon gibt; sie räumt bisher nur beim Anbieter auf.
- forget-messages.ts löscht wartende Nachrichten, sobald der Chat nicht mehr besteht. Wecken folgt nur Chats, die es gibt. Ein Rest löst dort also nichts aus, bleibt aber für immer liegen.

REGEL: ERST FESTHALTEN, DANN LÖSCHEN
1. Prüfen wie heute (canDelete). Arbeitet der Chat, wird nichts gelöscht.
2. Kennung in stand.json unter „loeschen“ schreiben und bestätigt sichern. Ab hier gilt der Chat als gelöscht: Er steht in keiner Liste, und niemand kann ihm senden. Lässt sich das nicht sichern, bleibt alles, wie es war, mit Grund.
3. Auslöser stoppen, im Speicher und auf der Platte: Wecken, wartende Nachrichten, Automationen.
4. Alte Datei, dann Ende und Chat (Reihenfolge aus 375).
5. Alle übrigen Bestände nach der Tabelle, dazu der Anbieter.
6. Erst wenn alles gelang, die Kennung aus „loeschen“ nehmen. Stand der Chat in der alten Datei, bleibt sie unter „entfernt“.
Bricht es irgendwo ab, macht der nächste Start bei 3 weiter, bevor Wecken und Nachrichten beginnen. Jeder Schritt darf doppelt laufen. Scheitert ein Bestand dauerhaft, bleibt die Kennung stehen; der Chat ist trotzdem weg und löst nichts aus.
Damit gibt es keinen halben Stand: Vor Schritt 2 ist der Chat ganz da, danach ganz weg.

VIER BEDINGUNGEN
1. Aufgeräumt wird nur, was ausdrücklich gelöscht wurde, nie, was gerade fehlt. Eine unlesbare Datei, ein geschlossenes Projekt oder eine Liste des Anbieters, die nicht antwortet, sind kein Löschen.
2. Darum eine Stelle, die mit 375 kippt: exists() in native-archive.ts sagt heute „vorhanden“, wenn das ganze Register unlesbar ist. Mit einzelnen Dateien ist ein beschädigter Chat nur einer von vielen. Er muss weiter als vorhanden zählen, sonst löscht forget-messages.ts seine wartenden Nachrichten. Bitte als kritisches Kriterium in 375, mit Test.
3. Löschen und „Ordner vergessen“ nehmen denselben Weg, auch mit vielen Chats auf einmal, ebenso das Aufräumen nach gescheiterten Starts (session-start.ts, workflow-native-delivery.ts).
4. Sessions, die Minimap nur auflistet, löscht Minimap nicht. Ihre Einträge (Favorit, Gelesen, Gruppe) bleiben; sie sind klein und lösen nichts aus. Der Nutzer behält so seinen Favoriten, wenn er die Session fortsetzt. Das ist heute so gewollt.

PRÜFUNG
- Abbruch nach jedem der sechs Schritte, danach neu starten: Chat weg, kein Lauf beginnt, kein Rest in einem Bestand.
- Ein Bestand lässt sich nicht schreiben: Chat weg, nächster Start räumt zu Ende.
- Ein beschädigter Chat: Alle zugehörigen Einträge bleiben.
- Regeltest: Jede Datei mit Sessionkennungen hat eine Zeile mit ihrer Löschregel.
- Suche nach der Kennung im ganzen Profil nach dem Löschen: Treffer nur unter „entfernt“, im Ereignisjournal (läuft nach 7 Tagen ab) und dort, wo die Tabelle „bleibt, weil …“ sagt.

WAS VOR DEM MERGE NÖTIG IST
Nötig: der Löschweg, die Löschregel je Bestand, Bedingung 2. Sinnvoll, weil danach teurer: chat-list.json. Nicht nötig: alles andere aus Teil 1.

ADR
Ein kurzer neuer ADR lohnt sich: „Was zu einem Chat gehört und wie er gelöscht wird“, mit der Zuordnung aus Teil 1, der Regel „erst festhalten, dann löschen“ und „fehlt ist nicht gelöscht“. Er gilt später auch für SQLite (sessions/128) und den Session-Dienst. Sagt ihr und die Leitung zu, schreibe ich den Text; die Nummer vergebt ihr.

FÜR DEN NUTZER, in einem Satz: Löscht er einen Chat, verschwindet auch alles, was dazugehört, einschließlich wartender Nachrichten und Weckungen. Einträge für Tickets auf dem Board verlieren dabei ihre Verknüpfung zu diesem Chat. Bitte beim Bestätigen des Löschens so sagen, falls es dort noch nicht steht.
