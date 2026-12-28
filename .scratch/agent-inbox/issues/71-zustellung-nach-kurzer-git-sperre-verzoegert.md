---
stage: verify
---

# 71: Nach einer kurzen Sperre von Git kommt eine Zustellung bis zu zwei Minuten zu spät

**What to build:** Trifft eine kurze Sperre von Git genau den Abgleich der Inbox, beginnt ein Auftrag an ein Projektprofil erst nach 30 Sekunden oder bis zu zwei Minuten, obwohl die Sperre längst weg ist.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Trifft eine kurze Sperre von Git genau den Abgleich der Inbox, beginnt ein Auftrag an ein Projektprofil erst nach 30 Sekunden oder bis zu zwei Minuten, obwohl die Sperre längst weg ist.

## Was passieren sollte

Endet die Sperre, beginnt der Auftrag nach wenigen Sekunden, ohne neues Ereignis und genau einmal. Bleibt die Sperre, fragt Minimap immer seltener. Schließt das letzte Fenster des Ordners, fragt nichts mehr.

## Abnahmekriterien

- [x] Trifft die Sperre den ersten Abgleich der Zustellung und endet sie, beginnt der Auftrag ohne neues Ereignis deutlich vor 30 s, und nur einmal. Der Test ist ohne die Behebung rot.
  - Prüfung: standard · Test mit echtem Koordinator, Anspruch und Journal; Gegenprobe auf dem alten Code · manual
  - Beleg: test · dispatch-lock.test.ts grün, zugestellt nach unter 3 s; auf dem alten Code nach 10 s noch nichts zugestellt · f85cba383
- [x] Steht der Checkout nur während eines Scans nicht fest, meldet das Lesemodell ohne Wächterereignis bald einen Stand mit Checkout. Der Test ist ohne die Behebung rot.
  - Prüfung: standard · Test mit gestellter Uhr; Gegenprobe auf dem alten Code · manual
  - Beleg: test · read-model.test.ts grün, neuer Stand binnen 2 s; auf dem alten Code bleibt der Checkout offen · f85cba383
- [x] Eine dauerhafte Sperre erzeugt keine Dauerlast: höchstens fünf eigene Versuche mit wachsendem Abstand, danach nur der vorhandene Takt.
  - Prüfung: standard · Test über zehn Minuten gestellter Zeit · manual
  - Beleg: test · delivery-reprojection.test.ts: Versuche nach 1, 3, 7, 15 und 31 s, dann keiner; read-model.test.ts: unter neun Scans in 100 s · f85cba383
- [x] Nach Erfolg, `suspend` oder Abbau fragt nichts mehr, auch nicht aus einem noch laufenden Abgleich.
  - Prüfung: standard · Test; Gegenprobe ohne das Aufhören · manual
  - Beleg: test · delivery-reprojection.test.ts, dispatch-lock.test.ts und read-model.test.ts grün; ohne das Aufhören ist der erste rot · f85cba383
- [x] `agent-lock.real-git.test.ts` hängt nicht mehr am Takt: Der Fake-Wächter meldet die neue Datei, und `settled` liest den Checkout wie die App. Die Wartezeiten bleiben gleich.
  - Prüfung: standard · Test mehrmals hintereinander · manual
  - Beleg: test · fünf Läufe in Folge grün, der Fall mit dem Projektprofil dauert je unter 1 s · f85cba383
- [ ] Trifft die Sperre die Prüfung zwischen Reservierung und Start, geht der Auftrag nicht verloren: Er beginnt nach der Sperre genau einmal, oder der Nutzer kann ihn ohne Umweg wiederholen.
  - Prüfung: critical · Test mit einer Sperre nach dem Anspruch; nie zwei Starte, nie zwei Schreiber · manual

## Comments

27.12.2026 · Ursache, zwei Wege:

1. `gitCheckout` in `inbox-root.ts` lehnt unter `index.lock` oder `HEAD.lock` mit `unavailable` ab. `reconcile` in `dispatch.ts` machte daraus `false`, dasselbe wie „nichts zu tun“. Der Zusteller fragte darum erst im Takt von 30 s wieder.
2. Trifft die Sperre den Scan selbst, geht der Stand ohne `checkout` hinaus. Dann tut auch der Takt nichts, und die Abfrage des Branchs (alle 0,5 bis 2 s) sieht eine kurze Sperre oft nicht. Erst der Vollabgleich nach 120 s half.

Behebung: `reconcile` antwortet mit `changed`, `unchanged` oder `unsettled`. Bei `unsettled` fragt `delivery-reprojection.ts` mit `createRetry` nach 1, 2, 4, 8 und 16 s erneut. Das Lesemodell liest ohne Checkout im selben Abstand neu.

27.12.2026 · Vermutung bestätigt, nicht behoben (offenes Kriterium): Kommt die Sperre nach dem Anspruch und vor dem Start, sagt `sourceIsCurrent` in `tryStart` (`delivery-engine.ts`) nein, und der Auftrag steht als `uncertain` mit `interrupted`. Der Agent beginnt nie, auch nach der Sperre nicht; der Anspruch bleibt `running` und belegt den Empfänger. Doppelt zugestellt wird nichts. Der Test dazu in `dispatch-lock.test.ts` hält diesen Stand fest. Klein ist die Behebung nicht: Ein begonnener Anspruch lässt sich nicht zurückgeben, das Protokoll bräuchte dafür einen eigenen Schritt. Ein Warten an dieser Stelle hielte die Warteschlange samt Stopp auf und hülfe bei einem langen Commit nicht.

27.12.2026 · Aus dem Code gelesen, nicht nachgestellt: Fällt die Sperre in `begin` (`dispatch.ts`) und ist beim folgenden Abgleich schon wieder weg, wartet der Auftrag bis zum Takt von 30 s. War der Anspruch da schon belegt, aber noch nicht begonnen, wird er erst nach seiner Frist frei, also nach der Höchstdauer eines Turns.
