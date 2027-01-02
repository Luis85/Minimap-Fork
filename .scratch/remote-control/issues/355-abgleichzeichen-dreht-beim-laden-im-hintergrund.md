# 355: Das Abgleichzeichen dreht sich immer, wenn das Backlog im Hintergrund lädt

**What to build:** Lädt das Backlog von selbst einen neuen Stand, dreht sich das Abgleichzeichen im Kopf, bis er da ist, genau wie nach einem Tipp darauf.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-135 · Verwandt: 280 (Abgleich klein im Kopf), 337 (Zeichen für alle Hintergrundvorgänge), 354 (Liste aktualisiert sich ruhig)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

Befund aus der Abnahme des Backlogs.

## Was passiert

Der Nutzer am 28.12.2026: „ich muss ausserdem den sync button animiert sehen wenn immer die view im hintergrund lädt. Dass soll noch mit ins inkrement“ (ganzes Zitat in 354)

Das Zeichen steht still, während die Liste im Hintergrund lädt. Die Änderung danach kommt überraschend.

## Was passieren sollte

Das Zeichen kündigt an, dass gleich ein neuer Stand kommt.

## Schritte zum Nachstellen

1. Backlog öffnen und nichts antippen.
2. Eine Minute zusehen: Die Liste ändert sich, das Zeichen bleibt still.

## Ursache

**Belegt** (nur gelesen): `syncing` in `use-pulls.ts` gilt nur, während der Nutzer selbst abgleicht. Das Laden beim Öffnen, alle 15 Sekunden und beim Zurückkehren (`refresh`) setzt es nicht. Dass der Rechner nach einer Antwort im Hintergrund mit Git und GitHub abgleicht, erfährt das Handy nicht.

## Abnahmekriterien

- [ ] Das Zeichen dreht sich bei jedem Laden des Backlogs: beim Öffnen, von selbst, beim Zurückkehren in die App, beim Wechsel zu „Features“ und nach einem Tipp.
  - Prüfung: critical · Komponententest je Fall · Nutzer
- [x] Es beendet seine Umdrehung, statt mitten darin stehen zu bleiben. So ist auch ein sehr kurzes Laden zu sehen und flackert nicht.
  - Prüfung: standard · Komponententest mit gestellter Uhr · Nutzer
- [x] Der neue Stand erscheint, während oder unmittelbar nachdem sich das Zeichen dreht, nie ohne es.
  - Prüfung: critical · Komponententest
- [x] Beim Laden im Hintergrund bleibt der Knopf bedienbar: Ein Tipp gleicht mit GitHub ab. Gesperrt ist er nur während eines eigenen Abgleichs und ohne Verbindung.
  - Prüfung: critical · Komponententest
- [ ] Scheitert das Laden oder fehlt die Verbindung, steht das Zeichen still.
  - Prüfung: standard · Komponententest
- [x] Vorleser hören das Laden im Hintergrund nicht alle 15 Sekunden, nur einen selbst ausgelösten Abgleich.
  - Prüfung: standard · Komponententest
- [x] Mit „Bewegung reduzieren“ zeigt das Zeichen das Laden ohne Drehung.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Der Nutzer will es ausdrücklich noch in diesem Inkrement. 337 baut später darauf auf und ersetzt die Quelle; hier genügt das Laden des Handys.
- 28.12.2026, Feedback: Folge: Bei offenem Backlog dreht sich das Zeichen etwa alle 15 Sekunden kurz. Das entspricht dem Wunsch.
- 28.12.2026, Projektleitung: Freigegeben für #372, nach 313 und 350.
- 28.12.2026, Umsetzung: Örtlich gebaut, noch nicht gepusht; er geht mit 349 und 354 nach der Performance hinaus. Belege: `PullsCalm.test.ts`. Offen bei „Scheitert das Laden oder fehlt die Verbindung“: Das Scheitern ist getestet, der Fall ohne Verbindung gebaut, aber ohne eigenen Test. Das Drehen beim Laden sieht sich der Nutzer am Handy an.
