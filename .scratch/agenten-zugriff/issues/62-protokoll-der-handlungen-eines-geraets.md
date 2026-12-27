---
stage: verify
---

# 62: Protokoll der Handlungen eines Geräts

**What to build:** Der Kern hält fest, was ein gekoppeltes Gerät mit Wirkung getan hat, und das Fenster zeigt es je Gerät.

**Type:** task

**Blocked by:** 49, 45, 60, 61

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 11 · Entscheidungen 84, 149, 167, 203, 208, 188, 229, 230, 234

**Anforderungen:** A11, A23, A28

Entschieden mit E188; Abwägung in der [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 16: eigenes Protokoll, nur Handlungen mit Wirkung. Heute hält nichts fest, was ein Gerät getan hat. Das Ticket hängt an 60 und 61, weil Kriterium 1 deren Operationen prüft. Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden: wo „zuletzt gesehen“ liegt und wie oft es gespeichert wird (Kriterium 4), und die eine Zeile je Minute in Kriterium 2.

**Baut auf:** Pull Request #358 (Remote Control), seit dem 24. Dezember in `main`

**Zweite Prüfung nicht bestanden (24. Dezember 2026):** Fünf neue Befunde der Stufe P1, und zwei der ersten Prüfung sind nur zum Teil behoben (erster [Bericht](../../architecture/research/einordnung/j-pruefung-http-remote-control.md)). Die zweite Fassung des Entwurfs vom 25. Dezember 2026 (E195 bis E208) hat die dritte Prüfung nicht bestanden ([Bericht](../../architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md)): kein P0; „HTTP auf Loopback“ ist ohne offenen P1, fünf P1 betreffen Geräte am Tor. Gebaut wird erst, wenn der Nutzer das Gate für dieses Ticket freigibt.

**Zweite Fassung (25. Dezember 2026):** Die Kriterien sind nach den Befunden N1 bis N16 der [zweiten Prüfung](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md) und nach E195 bis E208 überarbeitet; welcher Befund wo steht, nennt die Erhebung in Teil 19.

**Runde 21 (25. Dezember 2026):** Die Entscheidungen E219 bis E224 und E234 bis E236 sind eingearbeitet. Stand je Befund der dritten Prüfung: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 19.5. Das Ticket bleibt gesperrt (E229), bis die schmale Nachprüfung gegen B1 bis B5 besteht (E230).

**Schmale Nachprüfung (25. Dezember 2026):** bestanden, kein P0, kein P1; ihre Hinweise der Stufe P2 stehen in den Kriterien ([Bericht](../../architecture/research/einordnung/q-nachpruefung-http-remote-control.md); Stand je Hinweis: [Erhebung](../../architecture/research/einordnung/f-http.md), Teil 19.7).

## Abnahmekriterien

- [x] Jeder Aufruf eines Geräts mit Wirkung (`sessions.send`, `steer`, `interrupt`, `answer`, `start`, `remote.input`) schreibt eine Zeile: Zeit, Kennung des Geräts, Operation, Session und das Ergebnis als Wort. Nie stehen Text, Taste oder Token darin. Lesende Aufrufe schreiben nichts.
  - Prüfung: critical · Test je Operation; Test sucht Auftragstext und Token im Protokoll · manual
  - Beleg: test · tests/unit/main/remote-control/device-audit.platform.test.ts und tests/unit/main/adapters/device-journal/journal.platform.test.ts · sechs Handlungen mit bekannter Session, keine Texte, Tasten oder Token · 9679897538
- [x] Ein schreibender Aufruf, den das Tor mangels Recht abweist, steht ebenfalls darin; ein abgewiesener lesender Aufruf schreibt nichts (Kriterium 1). Bei gleichen Ablehnungen einschließlich der Grenze (E208) schreibt es höchstens eine Zeile je Minute für dasselbe Gerät, dieselbe Operation und dasselbe Ergebnis. Die Zeile nennt die Anzahl bei Wiederholungen (Nachprüfung 27.12., 10:24). Verfällt ein vorgemerkter Auftrag, weil das Gerät entfernt wurde oder das Recht verlor (E234; 61, Kriterium 6), schreibt das eine Zeile mit diesem Ergebnis als Wort.
  - Prüfung: standard · Test: Aufruf ohne „Zusatzrechte“; Test: 100 Aufträge über der Grenze ergeben eine Zeile; Test: Gerät entfernen, während sein Auftrag vorgemerkt ist: eine Zeile mit dem Ergebnis, ohne den Text des Auftrags; Test: Ein abgewiesener lesender Aufruf schreibt keine Zeile · manual
  - Beleg: test · tests/unit/main/remote-control/device-audit.platform.test.ts · abgelehnte Eingaben, 100 Überschreitungen, Verfall bei Entzug und Zustellung bei sachfremdem Rechteverlust · 9679897538
- [x] Das Protokoll liegt im Profil neben dem Journal der Erteilungen, wird nur angehängt, hat eine Grenze für seine Größe und wandert nur vorwärts (A28).
  - Prüfung: standard · Test: Drehen der Datei bei der Grenze, alte Datei bleibt · manual
  - Beleg: test · tests/unit/main/adapters/device-journal/journal.platform.test.ts · alte, neue und unvollständige Generationen, Neustart und Größenwechsel · 9679897538
- [x] Das Fenster zeigt je Gerät „zuletzt gesehen“ und wann es zuletzt etwas getan hat. „Zuletzt gesehen“ setzt jeder Aufruf mit gültigem Gerätetoken, auch ein lesender und ein offener Strom: nur der Zeitpunkt, keine Zeile im Protokoll (E203). Er liegt im Profil neben dem Protokoll, nicht im Bestand, der Rechte trägt, und wird je Gerät höchstens einmal je Minute gespeichert. Das Lesen des Protokolls ist eine Operation mit dem Merkmal „nur der Mensch“. Texte nur aus dem Katalog `src/shared/i18n/`.
  - Prüfung: standard · Komponententest; Test je Art von Aufrufer; Test: Ein Gerät, das nur liest, ändert „zuletzt gesehen“ und schreibt keine Zeile · manual
  - Beleg: test · tests/unit/renderer/src/components/sessions/RemoteDevices.test.ts, tests/unit/main/agent-api/devices/seen-stream.test.ts und handlers.test.ts · Sichtung bei gültigem Zugang, laufendem Strom und Lesung, Abruf nur durch den Besitzer · 9679897538

## Comments

27.12.2026 · Entscheidungen des Nutzers: Obergrenze etwa 20 MB, die ältesten Einträge fallen weg (E337). Das Fenster zeigt je Gerät die letzten Handlungen mit Ergebnis (E338). Ist das Protokoll nicht zu schreiben, laufen Handlungen weiter, mit deutlichem Hinweis im Fenster (E339).

### Nacharbeit vom 27.12.2026

- `d53d1e00cf` · Die Protokollzeile behält beim Aus- und Einschalten dieselbe Sessionkennung des Rechners. Die flüchtige Kennung der Handyseite kommt nicht in die Datei. Die Tests in `device-audit.platform.test.ts` prüfen beide Freigaben.
- `175c288252` · Nachfragen zu einem Start teilen sich eine Ergebniszeile je Gerät und Anfrage. Der Kern hält das wirkliche Ergebnis fest, auch wenn er es nach einem Widerruf nicht mehr an das Gerät zurückgeben darf. Acht Gegenproben in `audit-result.test.ts`.
- `d3ac508bfa` · E337. Die Rotation prüft ältere Dateien vor dem Entfernen. Unvollständige, fremde oder während der Prüfung gewechselte Dateien und Verknüpfungen bleiben stehen. `generations.platform.test.ts` und `journal.platform.test.ts` prüfen auch den Neustart, den Wechsel der Stellenzahl und die letzten zwanzig Generationen.
- `5ab68a4a42` · E338 und E339. Der Verlauf zeigt je Gerät bis zu zwanzig Handlungen mit Zeit, Session und Ergebnis, auch verfallene Aufträge und zusammengefasste Ablehnungen. Nur das eigene Fenster liest diese Angaben. Schreibfehler verhindern keine Aufträge. Das Fenster warnt, und der Adapter meldet einmal den Systemcode ohne den Pfad. Belege in `RemoteDevices.test.ts`, `device-activity.test.ts` und `compose-abbau.test.ts`.

### Nachprüfung vom 27.12., 11:41 UTC

- `f8b00ecf89` · Die dauerhafte Sessionkennung unterscheidet zwei echte Starts mit derselben Anfrage. Eine neue Handykennung für dieselbe Session zählt weiterhin nur einmal. Beleg in `audit-result.test.ts`, auch für überlappende Aufrufe.
- `5680c78dd7` und `e83d918fd9` · Rücksprünge der Uhr beginnen eine neue Gruppe. Ein Übergabefehler zählt einzeln. Eine Sammelzeile mit verschiedenen bekannten Kennungen zeigt „Mehrere Sessions“. Der Hinweis auf Verfall nennt keine ungesicherte Ursache. Belege in `refusals.test.ts`, `RemoteDevices.test.ts` und `use-orders.test.ts`.
- `36fc014d8c` · Nach einem Schreibfehler prüft der nächste Abruf die aktuelle Generation und die Schreibfähigkeit mit einer kurzlebigen, privaten Datei. Ein entfallener Eintrag wird weder erfunden noch wiederholt. Die Probe im wiederhergestellten Ordner läuft auch nach einer früheren Generation grün (`journal.platform.test.ts`).
