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

## Urteil zu `76be9f23983f82d78d4c7bfca602ac6510b0b18f`, 25. Dezember 2026, 15:38 UTC

**Paket „App-Rahmen mit #351“ ist frei**, kein offener P0 oder P1. Der Commit ist der Merge aus `pr-357/stand` (1e693326d) und dem geprüften `f9025cfb1`; gegenüber `f9025cfb1` ändert er nur vier Dokumente zu Page Widgets, der Code ist gleich. Der freigegebene Zwischenstand M1 (1e693326d) gilt weiter.

| Prüfung | Commit | Ergebnis |
| --- | --- | --- |
| CI „Prüfungen“, Lauf 51805946763 | 76be9f239 | grün: Schnellprüfung samt Typen, betroffene Unit-Tests 1/2 und 2/2, Build und PTY, E2E Linux 1/2 und 2/2 |
| Regeltests, die Dokumente lesen | 76be9f239 | 609 grün |
| ESLint über 1097 geänderte Dateien | 76be9f239 | grün |
| `quality:change` | f9025cfb1 (gleicher Code) | grün, 187 geerbte Befunde; Befunde nach geschätzter Abdeckung zählt dort nur als Hinweis |
| `check:fast -- origin/main` | f9025cfb1 | 36051 grün, 13 rot, genau die bekannten Fälle dieser Maschine; dieselben Tests sind in der CI grün |
| `check:push -- --voll` | f9025cfb1 | zwei Schritte von der Speicherverwaltung beendet (ESLint Teil 1, oxlint), kein Regelverstoß; oxlint war in `check:fast` und CI grün, ESLint oben nachgeholt, alles Übrige grün |

Nicht gefahren: Windows, macOS, volle E2E-Suite, Abdeckung (die CI misst sie auf einem Entwurf nicht).

Offen, P2: RAHMEN351-3, MAIN333-2 (in `pr-357/main-79`).
