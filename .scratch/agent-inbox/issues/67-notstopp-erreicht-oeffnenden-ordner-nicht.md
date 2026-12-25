# 67: Der Notstopp meldet Erfolg und lässt einen Ordner aus, der gerade öffnet

**What to build:** Kommt der Notstopp, bevor Minimap einen Ordner fertig geöffnet hat, meldet er Erfolg, hält diesen Ordner aber nicht an: Dort beginnt danach ein Agent, auch nach einem Neustart.

**Type:** bug

**Status:** needs-triage

## Was passiert

„Notstopp in allen Ordnern“ meldet Erfolg, obwohl ein Ordner fehlt, der gerade erst öffnet. Sobald er offen ist, beginnt dort ein Agent mit der nächsten Nachricht, im selben Lauf und nach einem Neustart. Nichts zeigt, dass der Notstopp hier nicht gilt.

Meist ist das Zeitfenster kurz. Läuft in dem Ordner beim Öffnen ein Commit, dauert es so lange wie dessen Sperre (`.git/index.lock`), bei `git commit -a` mit einem langsamen Hook also Sekunden bis Minuten. Ein Ordner, der vor dem Commit schon offen war, ist nicht betroffen: Seine Pause wird gespeichert und hält.

Ursache: `emergency()` in `src/main/agent-inbox/delivery-service.ts` geht nur über die Ordner, die die Zustellung schon kennt (`environments`). Dorthin kommt ein Ordner erst, wenn der Koordinator seinen Stamm geprüft hat (`writable` in `coordinator.ts`); bei einer Sperre lehnt `gitCheckout` in `inbox-root.ts` ab. Ein fehlender Ordner zählt nicht als Fehler, und ohne jeden Ordner ist die Antwort ebenfalls `ok`. Gemerkt wird der Notstopp für ihn nirgends.

## Was passieren sollte

Meldet Minimap den Notstopp als erfolgt, beginnt in keinem geöffneten oder gerade öffnenden Ordner ein Agent, bis der Nutzer dort fortsetzt, auch nicht nach einem Neustart. Lässt sich das nicht speichern, sagt Minimap es.

## Schritte zum Nachstellen

1. Zwei Ordner A und B mit eingerichteter Inbox. In B einen Hook `pre-commit` anlegen, der eine Minute wartet, und `git commit -a` starten (ohne `-a` gibt Git die Sperre vor dem Hook frei).
2. A in Minimap öffnen, danach B, solange der Commit läuft.
3. In A den Notstopp auslösen und bestätigen. Minimap meldet keinen Fehler.
4. Den Commit enden lassen, B wieder ansehen oder Minimap neu starten und B öffnen.
5. In B eine Nachricht an einen Agenten senden, der von selbst startet: Er beginnt, die Inbox von B ist nicht angehalten.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über `createInboxDelivery` und `createInboxCoordinator` mit echtem Git · manual
- [ ] Meldet Minimap den Notstopp als erfolgt, beginnt danach in keinem Ordner, der offen ist oder gerade öffnet, ein Agent, bis der Nutzer dort fortsetzt: im selben Lauf und nach einem Neustart, auch wenn Minimap endet, bevor der Ordner offen ist.
  - Prüfung: review · Test je Zeitpunkt (vor, während und nach dem Öffnen, während einer Sperre von Git), je mit und ohne Neustart · manual
- [ ] Lässt sich der Notstopp für einen Ordner nicht speichern, meldet Minimap ihn nicht als erfolgt, sondern sagt es dort, wo er ausgelöst wurde: im Fenster und im Tray.
  - Prüfung: standard · Test mit scheiterndem Schreiben und ohne bekannten Ordner, für Fenster und Tray · manual
- [ ] Setzt der Nutzer einen Ordner fort, gilt das auch nach einem Neustart; ein alter Notstopp hält ihn nicht erneut an.
  - Prüfung: standard · Test: Notstopp, öffnen, fortsetzen, neu starten · manual
- [ ] Ein Ordner, der beim Notstopp schon offen war, hält wie heute an, auch während eines Commits.
  - Prüfung: standard · `tests/unit/main/agent-inbox/background.test.ts` und `delivery-chain.test.ts` unverändert grün · manual

## Comments

25.12.2026 · Aus dem Review des Umbaus der Zielarchitektur, dort Befund M2-20 (P1). Der Fehler steckt schon in `main` (nachgestellt auf `b26e44f0d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Im Umbau (PR #369) ist die Behebung unter dieser Kennung vorgesehen und stand am 25.12.2026 dort noch auf „offen“; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgestellt auf `b26e44f0d` mit zwei echten Git-Ordnern, echtem Koordinator und echtem Journal; Anbieter und Nachricht waren nachgebaut, die laufende App nicht geprüft. Notstopp in A, während B öffnet, und ebenso, während B gesperrt ist: jeweils `ok`, B nicht pausiert, ein Turn beginnt, mit und ohne Neustart. War B vorher offen, hält der Notstopp in allen vier Fällen (mit und ohne Sperre, mit und ohne Neustart). Scheitert das Schreiben ins Journal, kommt schon heute `unavailable`.

25.12.2026 · Unterschied zum Befund: Im Umbau merkt sich Minimap den Notstopp für einen solchen Ordner im Speicher, er geht dort erst beim Neustart verloren. In `main` fehlt auch diese Vormerkung, darum beginnt der Agent schon im selben Lauf. Vorschlag aus dem Review: den Notstopp in den Daten der App ablegen, bis jeder betroffene Ordner ihn übernommen hat; mindestens `unavailable` melden, solange ein Ordner noch öffnet.
