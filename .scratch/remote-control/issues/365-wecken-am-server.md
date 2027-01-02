---
stage: verify
---

# 365: Agenten können sich auch am Server wecken lassen

**What to build:** Läuft Minimap als Server ohne Fenster, kann ein Chat dort Ereignisse und Dateien abonnieren und sich zu einer Zeit wecken lassen wie in der App.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 138 (Ereignisse abonnieren), 139 (Wecken nach Zeit), 145 (Remote Control am Server), 366 (Server als Dienst)

Plan: [Remote Control per CLI](../specs/cli-server.md)

## Was passiert

Der Nutzer arbeitet seit dem 28.12.2026, 23:56 Uhr, über den Server und will das behoben haben: „deine probleme müssen auch gefixed werden“ (29.12.2026).

`chat.schedule`, `chat.scheduled` und `chat.subscriptions` antworten dort mit `unavailable`. Schon bestehende Abos auf Dateien wecken weiter. Ein Chat kann also kein Abo sehen, verlängern oder beenden und keine Zeit setzen; laufen die alten ab, bleibt er stehen.

## Ursache

**Belegt** (gelesen auf `66a20eadcc`): `servedSources` in `src/main/device-sessions/served.ts` setzt `agentWakes: undefined`. Der Kommentar nennt den Grund: Nur die Freigabe der App nimmt Wünsche der Agenten an, zwei täten es doppelt. Am Server ohne App gibt es diese andere Freigabe nicht. Aus demselben Grund fehlen dort `publish` und `publishWork`; **vermutet**, nicht geprüft: Draft-PRs zu Ideen vom Handy werden am Server nicht nachgeführt.

## Abnahmekriterien

- [x] Am Server ohne laufende App kann ein Chat abonnieren, seine Abos ansehen und beenden, eine Zeit setzen, ansehen und zurücknehmen. Die Rückfrage beim Menschen erscheint am Handy wie bisher.
  - Prüfung: critical · Test am Server mit jeder dieser Operationen · standard
- [x] Ein Abo und eine geplante Zeit überstehen den Neustart des Servers und den Wechsel zwischen App und Server; jedes Ereignis weckt genau einmal.
  - Prüfung: critical · Test mit Neustart und mit gespeichertem Stand der App · standard
- [x] Gibt es im selben Kern schon eine Freigabe der App, nimmt weiter nur eine von beiden die Wünsche an.
  - Prüfung: critical · Test mit beiden · standard
- [x] Zu `publish` und `publishWork` steht im Ticket, ob am Server etwas fehlt; wenn ja, ist es behoben oder hat ein eigenes Ticket.
  - Prüfung: review

## Comments

- 29.12.2026, Projektleitung: Angelegt und freigegeben, noch in #372: Es ist ein Fehler, und ohne ihn bleiben Projektleitung, Feedback und Integration am Server stehen, sobald ihre Abos ablaufen (2. bis 4.1.2027).
- 29.12.2026, Projektleitung: Geht in 369 auf (ein Weg für App und Server). Die Kriterien hier gelten dort mit.
- 29.12.2026, Projektleitung: Entscheidung des Nutzers: „wir brauchen auch die weckungen am server, keine zwei wege“. Kommt in #372, über dieselbe Stelle wie in der App.
- 29.12.2026, Umsetzung: **Gebaut** (`af6f81ea80`, noch nicht gepusht). App und Server nehmen Wünsche an derselben Stelle an (`offerToAgents`, `agentWakes`); `served.ts` schaltet sie nicht mehr ab. Laufen beide Freigaben im selben Kern, weckt je Projekt nur die, die am längsten läuft und es offen hat (`wakers.ts`); endet sie, übernimmt die andere. Belege: `server-wakes.test.ts`, drei Fälle: jede Operation am Server ohne App samt Rückfrage am Handy; Neustart und Wechsel App → Server → App, jedes Ereignis, jede Datei und jede Zeit genau einmal; beide zugleich und die Übernahme. Alle 871 Tests der Fernsteuerung grün.
- **`publish` und `publishWork`:** Das Nachführen bestehender Draft-PRs fehlt am Server nicht, das übernimmt die nicht laufende Freigabe der App im selben Kern (nur gelesen, nicht am Server ausprobiert). Es fehlt das **Anlegen** vom Handy. Ebenso gesperrt sind dort Datei-, Tages- und Ereignisweckung **vom Handy** einzustellen (`wake`, `daily`, `events`). Beides gehört zu 369.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
