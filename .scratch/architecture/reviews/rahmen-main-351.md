# Rahmen: Abgleich mit #333 und #351

Geprüft: `8ca2230b5e3224dfee2ebaa01138a193d2d5428e` (`pr-357/main-351`), zwei Prüfer und zwei Gegenprüfer, 25. Dezember 2026. **Kein P0 oder P1 aus dem Abgleich.** Der Merge wartet auf M1 des Rahmens und auf meine lokalen Prüfungen (Typen, `quality:change`).

- **REL-63, REL-77:** im Code weg. Kein Import zeigt ins Leere, von fünf neuen Importen des Rahmens sind vier gelöst, der fünfte steht nach Entscheidung 80 auf der Liste. Der Lauf von `vue-tsc` fehlt noch.
- **Verlust:** keiner. Alle entfernten `expect`-Zeilen hat `main` selbst entfernt.
- **Von Hand gelöste Importe:** Vorschlag, Anfrage und Hinweis erscheinen wie auf `main`, in derselben Reihenfolge. Nach dem Abbau bleibt kein Zuhörer übrig. Die frühere Anmeldung am Fenster ändert keinen Klick, keine Taste und keinen Fokus.
- **Listen:** `imports/workflows.txt` 10 auf 11 (Entscheidung 80), `store-importers/workflow.txt` 48 auf 47. Gegenproben mit neuem Import und neuer Liste sind rot.
- **MAIN333-1 und 3:** weg. **MAIN333-2:** weiter offen (P2).

## Befunde

| Befund | Stelle | Was | Vorschlag |
| --- | --- | --- | --- |
| MAIN333-2 (P2) | Plan des Rahmens Z. 18, 19, 53, 99, 400; Tickets 13 und 62 | 25 Arten von Beiträgen, 11 nach Maß, sechs Behälter; es sind 27, 13 und sieben (`autopilotTemplates`, `autopilotStack`) | Zahlen nachführen. Geänderte Kriterien dem Nutzer vorlegen, am besten „jede Art aus `define.ts`“ |
| RAHMEN351-1 (P2) | Ticket 21, Z. 31 | Das neue Kriterium nennt `LINES`, das es nicht mehr gibt | vor dem Merge: Zahl in der ersten Zeile von `imports/workflows.txt` |
| RAHMEN351-2 (P2) | Ticket 72, Z. 33 | Der Kommentar nimmt den Vorschlag eines Agenten in den Behälter auf, Entscheidung 66 nennt nur Freigabe-Anfragen | als offene Frage an den Nutzer kennzeichnen |
| RAHMEN351-3 (P2) | Plan Z. 54, Ticket 25 | Die Zeile zu A17 mischt 499, 498 und 513; `main` liegt rechnerisch bei 506 statt 492 | Sätze umstellen, `main` nachmessen |

## CALM-1. P1, steckt in `main` · Nach einem Tastendruck wechselt ein Agent die Ansicht trotzdem

- **Stelle:** `src/renderer/src/composables/use-window-key.ts:36` mit `use-calm-window.ts:88`
- **Beleg:** `.scratch/agenten-zugriff/spec.md:172` und Ticket agenten-zugriff/10 verlangen einen Vorschlag statt eines Wechsels, wenn in den letzten 2 s eine Taste kam. In der App hört `use-calm-window` keine Tasten: `useWindowKey` hängt ein `onMounted` an eine schon montierte Instanz. 100 ms nach einer Pfeiltaste außerhalb eines Feldes antwortet `view.steer` mit `shown`. Zweimal nachgestellt, auf `50b7e5796` und `8ca2230b5` gleich. Mit dem Rad kommt richtig `suggested`; Felder und Terminal sind anders geschützt.
- **Vorschlag:** Dieselbe Bedingung wie in `use-dom-event.ts` (`!instance.isMounted`); in der Probe behebt sie es. Dazu ein Fall in `AccessStatus.test.ts`: Taste auf `body`, dann `view.steer`, Antwort `suggested`.
- Hält weder Abgleich noch M1 auf, weil `main` den Fehler genauso hat (wie KIT-14).

## Nachprüfung CALM-1, 25. Dezember 2026

Prüfer und Gegenprüfer auf `3cb62b8ef445318851bd765583b15fc076ed7f98` (`pr-369/paket-calm-1`). **CALM-1 ist weg, darf gemergt werden.** Probe über die echte `EnvironmentView`: 13 von 13 grün, ohne die Behebung 8 rot. Keine Lecks, keine doppelten Zuhörer, Kürzel und Esc unverändert, keine `expect`-Zeile geändert, kein neuer Befund. In der laufenden App nicht geprüft.
