---
stage: verify
---

# 67: Der Notstopp meldet Erfolg und lässt einen Ordner aus, der gerade öffnet

**What to build:** Kommt der Notstopp, bevor Minimap einen Ordner fertig geöffnet hat, meldet er Erfolg, hält diesen Ordner aber nicht an: Dort beginnt danach ein Agent, auch nach einem Neustart.

**Type:** bug

**Status:** needs-triage

## Was passiert

Kommt der Notstopp, bevor Minimap einen Ordner fertig geöffnet hat, meldet er Erfolg, hält diesen Ordner aber nicht an: Dort beginnt danach ein Agent, auch nach einem Neustart.

„Notstopp in allen Ordnern“ meldet Erfolg, obwohl ein Ordner fehlt, der gerade erst öffnet. Sobald er offen ist, beginnt dort ein Agent mit der nächsten Nachricht, im selben Lauf und nach einem Neustart. Nichts zeigt, dass der Notstopp hier nicht gilt.

Meist ist das Zeitfenster kurz. Läuft in dem Ordner beim Öffnen ein Commit, dauert es so lange wie dessen Sperre (`.git/index.lock`), bei `git commit -a` mit einem langsamen Hook also Sekunden bis Minuten. War der Ordner vor dem Commit schon offen, hält ein Notstopp aus einem anderen Fenster oder aus dem Tray ihn an, auch nach einem Neustart.

Kommt der Notstopp aus dem Fenster des Ordners, in dem gerade der Commit läuft, meldet Minimap einen Fehler und hält gar keinen Ordner an, auch nicht die anderen: `manageChain` in `src/main/ipc/routes/inbox.ts` prüft zuerst den eigenen Ordner und bricht bei der Sperre ab.

Ursache: `emergency()` in `src/main/agent-inbox/delivery-service.ts` geht nur über die Ordner, die die Zustellung schon kennt (`environments`). Dorthin kommt ein Ordner erst, wenn der Koordinator seinen Stamm geprüft hat (`writable` in `coordinator.ts`); bei einer Sperre lehnt `gitCheckout` in `inbox-root.ts` ab. Ein fehlender Ordner zählt nicht als Fehler. Gemerkt wird der Notstopp für ihn nirgends.

## Was passieren sollte

Meldet Minimap den Notstopp als erfolgt, beginnt in keinem geöffneten oder gerade öffnenden Ordner ein Agent, bis der Nutzer dort fortsetzt, auch nicht nach einem Neustart. Lässt sich das nicht speichern, sagt Minimap es. Ein Ordner, der sich nicht anhalten lässt, hindert den Notstopp nicht daran, alle anderen anzuhalten.

## Schritte zum Nachstellen

1. Zwei Ordner A und B mit eingerichteter Inbox. In B einen Hook `pre-commit` anlegen, der eine Minute wartet, und `git commit -a` starten (ohne `-a` gibt Git die Sperre vor dem Hook frei).
2. A in Minimap öffnen, danach B, solange der Commit läuft.
3. In A den Notstopp auslösen und bestätigen. Minimap meldet keinen Fehler.
4. Den Commit enden lassen, B wieder ansehen oder Minimap neu starten und B öffnen.
5. In B eine Nachricht an einen Agenten senden, der von selbst startet: Er beginnt, die Inbox von B ist nicht angehalten.

## Abnahmekriterien

- [x] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über `createInboxDelivery` und `createInboxCoordinator` mit echtem Git · manual
  - Beleg: test · tests/unit/main/app/delivery-emergency.test.ts, tests/unit/main/app/delivery-stop-kept.real-git.test.ts, tests/unit/main/ipc/routes/inbox-emergency.real-git.test.ts; je Kriterium beurteilt im Review `m2-notstopp.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Meldet Minimap den Notstopp als erfolgt, beginnt danach in keinem Ordner, der offen ist oder gerade öffnet, ein Agent, bis der Nutzer dort fortsetzt: im selben Lauf und nach einem Neustart, auch wenn Minimap endet, bevor der Ordner offen ist.
  - Prüfung: review · Test je Zeitpunkt (vor, während und nach dem Öffnen, während einer Sperre von Git), je mit und ohne Neustart · manual
  - Beleg: test · tests/unit/main/app/delivery-emergency.test.ts, tests/unit/main/app/delivery-stop-kept.real-git.test.ts, tests/unit/main/ipc/routes/inbox-emergency.real-git.test.ts; je Kriterium beurteilt im Review `m2-notstopp.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Lässt sich der Notstopp für einen Ordner nicht speichern, meldet Minimap ihn nicht als erfolgt, sondern sagt es dort, wo er ausgelöst wurde: im Fenster und im Tray.
  - Prüfung: standard · Test mit scheiterndem Schreiben, je für Fenster und Tray: ein Ordner bekannt, ein anderer öffnet noch oder ist gesperrt; am Dienst auch ohne jeden bekannten Ordner · manual
  - Beleg: test · tests/unit/main/app/delivery-emergency.test.ts, tests/unit/main/app/delivery-stop-kept.real-git.test.ts, tests/unit/main/ipc/routes/inbox-emergency.real-git.test.ts; je Kriterium beurteilt im Review `m2-notstopp.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Setzt der Nutzer einen Ordner fort, gilt das auch nach einem Neustart; ein alter Notstopp hält ihn nicht erneut an.
  - Prüfung: standard · Test: Notstopp, öffnen, fortsetzen, neu starten · manual
  - Beleg: test · tests/unit/main/app/delivery-emergency.test.ts, tests/unit/main/app/delivery-stop-kept.real-git.test.ts, tests/unit/main/ipc/routes/inbox-emergency.real-git.test.ts; je Kriterium beurteilt im Review `m2-notstopp.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Der Notstopp hält aus jedem Fenster und aus dem Tray alle erreichbaren Ordner an, auch wenn im Ordner des Fensters gerade ein Commit läuft, und nennt den Rest als Fehler.
  - Prüfung: standard · Test an der Route mit zwei vorher offenen Ordnern und einer Sperre in einem: ausgelöst im gesperrten Ordner, im anderen und aus dem Tray, je mit und ohne Neustart · manual
  - Beleg: test · tests/unit/main/app/delivery-emergency.test.ts, tests/unit/main/app/delivery-stop-kept.real-git.test.ts, tests/unit/main/ipc/routes/inbox-emergency.real-git.test.ts; je Kriterium beurteilt im Review `m2-notstopp.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3

## Comments

25.12.2026 · Aus dem Review des Umbaus der Zielarchitektur, dort Befund M2-20 (P1). Der Fehler steckt schon in `main` (nachgestellt auf `b26e44f0d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Im Umbau (PR #369) ist die Behebung unter dieser Kennung vorgesehen und stand am 25.12.2026 dort noch auf „offen“; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgestellt auf `b26e44f0d` mit zwei echten Git-Ordnern, echtem Koordinator und echtem Journal; Anbieter und Nachricht waren nachgebaut, die laufende App nicht geprüft. Notstopp in A, während B öffnet, und ebenso, während B gesperrt ist: jeweils `ok`, B nicht pausiert, ein Turn beginnt, mit und ohne Neustart. War B vorher offen, hält der Notstopp in allen vier Fällen (mit und ohne Sperre, mit und ohne Neustart). Scheitert das Schreiben ins Journal, kommt schon heute `unavailable`.

25.12.2026 · Unterschied zum Befund: Im Umbau merkt sich Minimap den Notstopp für einen solchen Ordner im Speicher, er geht dort erst beim Neustart verloren. In `main` fehlt auch diese Vormerkung, darum beginnt der Agent schon im selben Lauf. Vorschlag aus dem Review: den Notstopp in den Daten der App ablegen, bis jeder betroffene Ordner ihn übernommen hat; mindestens `unavailable` melden, solange ein Ordner noch öffnet.

25.12.2026 · Gegenprobe an der echten Route: Aus dem Fenster des Ordners mit laufendem Commit kommt `unavailable`, und auch der andere Ordner ist nicht angehalten; aus dem Tray sind beide angehalten.

- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Alle Kriterien belegt.
