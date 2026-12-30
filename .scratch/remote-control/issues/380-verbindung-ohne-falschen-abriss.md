# 380: Die Verbindung zum Handy reißt scheinbar ab und überträgt mehr als nötig

**What to build:** „Verbindung verloren“ erscheint nur, wenn der Rechner wirklich nicht erreichbar ist. Öffnen und Senden warten nicht auf neu aufgebaute Verbindungen oder doppelt geladene Verläufe.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-143 · Verwandt: 313 und 350 (Auslastung), 359 (Senden), 361 und 363 (messen), 371 und 375 (Chats laden), 379 (Hinweis)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 28.12.2026, über den Eingang: „Das öffnen von sessions in remote control dauert sehr lange, oft sehe ich ‚connection loss‘“ und „auch das senden von prompts dauert sehr lange, insgesamt fühlt sich remote control hakelig an mit viel latenz“

## Was passieren sollte

Eine Session öffnet zügig, Senden reagiert sofort, und die Meldung kommt nur bei einem echten Abriss.

## Schritte zum Nachstellen

Nicht sicher nachgestellt. Vorschlag zum Prüfen der Vermutung:

1. Einen Chat am Handy öffnen und rund sechs Sekunden nichts tun.
2. Genau dann eine Nachricht senden, viele Male wiederholt, möglichst automatisch.
3. Zählen, wie oft „Verbindung verloren“ erscheint, obwohl der Rechner läuft.

## Ursache

**Belegt** (nur gelesen, 29.12.2026):

- Der Server setzt keine eigene Haltezeit für ruhende Verbindungen (`src/main/adapters/remote-control/index.ts`). Es gilt die Vorgabe von Node.
- Antworten gehen ohne Komprimierung hinaus.
- Mit laufendem Strom fragt das Handy alle 15 s nach (`use-live.ts`), also seltener, als eine ruhende Verbindung hält.
- Scheitert ein Auftrag, gilt das Handy sofort als getrennt; beim Lesen erst nach 3 s (`use-connection.ts`). Vor dem Nachfragen wartet es 2 s (`outcome.ts`).

**Gemessen** (von der Session „Produkt Manager“, 28.12.2026, von Feedback nicht wiederholt): Der Rechner schließt ruhende Verbindungen nach rund 6 s. Umlaufzeit im WLAN im Median 36 ms, bei wenigen Werten. Während einer Antwort lädt das Handy bei jeder Änderung die letzte Seite des Verlaufs neu, bis etwa 60.000 Zeichen.

**Vermutet:** Sendet das Handy genau dann, wenn der Rechner die ruhende Verbindung schließt, scheitert der Auftrag. Das zeigt sofort „Verbindung verloren“ und kostet mindestens 2 s, ohne echten Abriss. Ein Teil der Meldungen kam wahrscheinlich von Neustarts der App: neun zwischen 11:45 und 15:37 Uhr.

## Abnahmekriterien

- [x] Die Vermutung ist geprüft: Sendeversuche rund um das Schließen einer ruhenden Verbindung, mit Zahl der Fehlschläge vorher und nachher.
  - Prüfung: critical · Messung vor dem Bau, Ergebnis hier · standard
- [x] Läuft der Rechner, führt eine geschlossene ruhende Verbindung weder zu „Verbindung verloren“ noch zu Wartezeit.
  - Prüfung: critical · Test mit geschlossener Verbindung · standard
- [x] Ein Auftrag kommt dabei nie doppelt an. Ein neuer Versuch trägt dieselbe Kennung.
  - Prüfung: critical · Test: Abriss vor, während und nach der Annahme · standard
- [ ] Ein echter Abriss wird höchstens so spät gemeldet wie heute beim Lesen.
  - Prüfung: critical · Test mit beendetem Server · standard
- [x] Verlauf und Listen kommen komprimiert an, sofern die Messung einen Gewinn zeigt. Bytes und Zeit am Rechner stehen vorher und nachher hier.
  - Prüfung: review · Messung mit einem langen Verlauf · manual
- [ ] Während einer Antwort überträgt der Rechner nur, was neu ist, nicht jedes Mal die ganze Seite.
  - Prüfung: critical · Test: Datenmenge je Änderung bei langem Verlauf · standard
- [ ] Startet der Server für einen neuen Stand neu, sagt das Handy das statt „Verbindung verloren“ und verbindet sich danach von selbst.
  - Prüfung: review · Neustart mit verbundenem Handy · Nutzer
- [ ] Der Nutzer öffnet und sendet am iPhone ohne unerklärte Meldung.
  - Prüfung: review · am Gerät · Nutzer

## Comments

- 29.12.2026, Feedback: angelegt aus zwei Meldungen im Eingang vom 28.12.2026, 16:01 und 16:03 Uhr. Die Auslastung des Rechners (313, 350, 371, 375) ist dort in Arbeit und gehört nicht hierher. Lässt sich das teilen, zuerst die ersten vier Kriterien; Komprimierung und Teilstände danach.
- 29.12.2026, Projektleitung: Freigegeben für #372, zuerst die ersten vier Kriterien; der Nutzer will die Trägheit vor dem Merge behoben haben. Die Messung zu Datenmenge je Änderung und Komprimierung gleich mitmachen: Lädt das Handy während einer Antwort jedes Mal bis zu 60.000 Zeichen, gehört auch „nur, was neu ist“ in #372. Ergebnis hier eintragen, dann entscheide ich. Die Meldung beim Neustart des Servers kommt mit 366.
- 29.12.2026, Projektleitung: `d3c4a1042b` (langsames Lesen reißt die Verbindung nicht mehr ab, noch nicht gepusht) berührt dieselbe Stelle. Bitte prüfen, was davon hier schon erfüllt ist.
- 29.12.2026, Umsetzung: **Vermutung bestätigt, am Nachbau.** Eigener Testserver mit den Werten der App, 400 Aufträge in einem Fenster von 60 ms um das Schließen einer ruhenden Verbindung:

  | Haltezeit | Verbindung lebt | gescheitert | angekommen |
  | --- | --- | --- | --- |
  | 5 s (bisher, Vorgabe von Node) | 6,0 s | 6 von 400 | 394 |
  | 60 s | länger als 20 s | 0 von 400 | 400 |

  Die sechs endeten mit `ECONNRESET`. Gemessen am selben Rechner ohne WLAN und mit Node statt Safari; mit Laufzeit im WLAN ist das Fenster vermutlich größer. Wie oft es den Nutzer traf, sagt das nicht.
- 29.12.2026, Umsetzung: **Gebaut, noch nicht gepusht:**
  - Der Rechner hält eine ruhende Verbindung 25 s offen, länger als die 15 s, nach denen das Handy in Ruhe fragt. Nicht länger, weil ein schlafendes Handy sonst seine acht Verbindungen belegt.
  - Reißt ein Auftrag ab, fragt das Handy sofort nach seiner Kennung statt nach 2 s; erst wenn auch das abreißt, wartet es. „Verbindung verloren“ kommt auch bei Aufträgen erst nach 3 s ohne Antwort, wie beim Lesen.
  - Kein doppelter Auftrag: Test mit Abriss nach der Annahme und demselben Auftrag noch einmal (`idle-connection.test.ts`). Abriss vor der Annahme prüft `sessions.node.test.ts` am Handy.
  - **Noch offen am zweiten Kriterium:** Einzelne Tipps wie Erlauben oder Ablehnen tragen keine Kennung und werden darum nicht wiederholt. Sie scheitern jetzt nur noch, wenn die Verbindung wirklich 25 s ruhte.
  - Von `d3c4a1042b` (373) schon erfüllt: Langsames Lesen gilt nicht als Abriss, solange der Strom lebt.
- 29.12.2026, Umsetzung: **Datenmenge.** Während einer Antwort holt das Handy bei jeder Änderung die ganze letzte Seite, höchstens rund achtmal je Sekunde, bis 65 KB je Mal. Komprimiert sind es 25 KB für 0,6 ms Rechenzeit; das ist gebaut. **Zu entscheiden:** „nur, was neu ist“ ist noch nicht gebaut. Vorschlag: mit 375, weil dort das Lesen eines Chats vom Ende her ohnehin neu entsteht.
- 29.12.2026, Projektleitung: „Nur, was neu ist“ kommt in #372, zusammen mit 375, aber als eigener Commit: Der Umzug der Chats bleibt für sich, damit man ihn allein prüfen und zurücknehmen kann. Offen bleibt das wiederholte Antippen von Erlauben und Ablehnen: Die Anfrage hat eine Kennung, und doppelte Antworten teilen sich seit 364 ihr Ergebnis. Bitte prüfen, ob das Handy eine abgerissene Antwort darum gefahrlos einmal wiederholen kann.
- 29.12.2026, Umsetzung: Kriterien 1 und 5 abgehakt, die Zahlen stehen oben (Bytes und Zeit am Nachbau gemessen).
- 29.12.2026, Umsetzung: Reißt eine ruhende Verbindung genau beim Antworten auf eine Anfrage ab, schickt das Handy dieselbe Antwort einmal wieder, mit derselben Kennung; „Alles erlauben“ wiederholt es nicht, weil es mehr als einer Anfrage gilt (`api/sessions.node.test.ts`). Mit der Haltezeit von 60 s scheiterte in der Messung keiner von 400 Versuchen. Kommt mit 369.
- 29.12.2026, Umsetzung: Rückmeldung des Nutzers am iPhone mit `c2d9553dcd`: Die Verbindung hat gehalten. Nach dem Wechsel des Ports von 47832 auf 47831 sah er zuvor nur „Disconnected“ und kam nach dem Hinweis auf die Website-Daten in Safari hinein. Welcher Schritt half, ist nicht bekannt.
- 30.12.2026, Projektleitung: Der Nutzer hat entschieden („accepted“): „Nur, was neu ist“ kommt nach dem Merge von #372, zusammen mit 386. Was schon in #372 ist (kein falscher Abriss, komprimierte Antworten), bleibt.
