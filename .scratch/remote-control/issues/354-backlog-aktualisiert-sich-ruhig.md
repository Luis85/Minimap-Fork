# 354: Das Backlog aktualisiert sich ruhig statt schlagartig

**What to build:** Kommt im Backlog ein neuer Stand an, gleiten Zeilen an ihren neuen Platz, neue blenden ein und entfallene aus. Was der Nutzer gerade liest oder antippt, bleibt stehen.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-135 · Verwandt: 218 (Verlauf bleibt ruhig), 317 (Backlog als Baum), 325 (Features), 355 (Abgleichzeichen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

Befund aus der Abnahme des Backlogs.

## Was passiert

Der Nutzer am 28.12.2026: „wenn das work backlog seinen state updated passiert das sehr abrupt und überraschend, ich muss ausserdem den sync button animiert sehen wenn immer die view im hintergrund lädt. Dass soll noch mit ins inkrement“

Ohne Zutun und ohne Vorwarnung stehen Zeilen plötzlich an anderer Stelle oder zeigen einen anderen Stand.

## Was passieren sollte

Man sieht, was sich geändert hat und wohin es ging, und trifft beim Tippen immer die Zeile, die man meinte.

## Schritte zum Nachstellen

1. Backlog, Ansicht „Arbeit“, Sortierung „Letzte Aktivität“ öffnen.
2. Am Rechner in einem Chat zu einem der unteren Einträge arbeiten lassen, oder das Handy nach einer Pause wieder öffnen.
3. Warten, bis die Liste neu lädt.

## Ursache

**Belegt** (nur gelesen):

- Solange das Backlog offen ist, lädt es alle 15 Sekunden neu und beim Zurückkehren in die App sofort (`use-pulls.ts`). Die Antwort ersetzt die ganze Liste in einem Schritt.
- Beim Öffnen steht erst der zuletzt gespeicherte Stand da, dann springt die Liste auf den neuen.
- „Letzte Aktivität“ sortiert bei jeder Antwort neu; ein Eintrag mit Unterzeilen zieht dabei alle mit (`tree-list.ts`).
- Bewegungen oder Übergänge für Zeilen gibt es auf der Handyseite nicht. Nur die Leseposition wird gehalten (`use-steady-scroll.ts`).

## Abnahmekriterien

- [ ] Ändert eine Zeile ihren Platz, gleitet sie in höchstens 300 ms dorthin. Neue Zeilen blenden ein, entfallene aus; die übrigen rücken gleitend nach.
  - Prüfung: critical · Test im Browser · Nutzer
- [ ] Ändert sich nur der Stand einer Zeile, etwa Prüfungen oder „Team arbeitet“, wechselt er weich, und ihre Höhe bleibt gleich, solange die dritte Zeile nicht dazukommt oder entfällt.
  - Prüfung: standard · Test im Browser · Nutzer
- [x] Während ein Finger auf der Liste liegt, sie rollt, eine Zeile gezogen wird oder ein Menü offen ist, ordnet sich nichts um. Der neue Stand kommt direkt danach.
  - Prüfung: critical · Komponententest je Fall
- [x] Ein Tipp trifft immer die Zeile, die beim Aufsetzen des Fingers unter ihm lag.
  - Prüfung: critical · Test im Browser
- [x] Die Leseposition bleibt wie heute, in „Arbeit“ und „Features“.
  - Prüfung: standard · vorhandene Tests
- [x] Ist der neue Stand gleich, bewegt und blinkt nichts.
  - Prüfung: standard · Komponententest
- [ ] Ändern sich sehr viele Zeilen auf einmal, etwa nach einem Filter oder Wechsel der Ansicht, blendet die Liste als Ganzes über.
  - Prüfung: standard · Test im Browser mit 100 Zeilen, ohne Ruckeln
- [ ] Mit „Bewegung reduzieren“ gibt es nur ein Überblenden, kein Gleiten.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Der Nutzer will es ausdrücklich noch in diesem Inkrement. Wird das Gleiten zu groß, wäre die kleinste nützliche Fassung: Überblenden statt Springen und kein Umordnen, während der Finger auf der Liste liegt.
- 28.12.2026, Feedback: Annahme: Die Liste ordnet sich weiter von selbst um; sie wartet nicht auf einen Knopf wie „Neuer Stand“.
- 28.12.2026, Projektleitung: Freigegeben für #372, nach 313 und 350. Zuerst die kleinste Fassung aus dem ersten Kommentar; das Gleiten nur, wenn es klein bleibt, sonst eigenes Ticket.
- 28.12.2026, Umsetzung: Kleinste Fassung örtlich gebaut, noch nicht gepusht. Ein neuer Stand blendet in 0,18 s über, statt zu springen. Er wartet, solange ein Finger aufliegt, die Liste rollt oder ein Menü offen ist. Geladen wird nicht öfter als bisher. Ein Tipp während des Überblendens trifft, was schon da ist. Browser ohne diese Fähigkeit zeigen den neuen Stand sofort. **Das Gleiten einzelner Zeilen ist nicht dabei:** Bei verschachtelten Zeilen und gehaltener Leseposition wird es größer; Vorschlag: eigenes Ticket. Im echten Browser ist es noch nicht geprüft; Kriterien mit „Test im Browser“ bleiben offen.
- 28.12.2026, Umsetzung: Im Browser geprüft, mit nachgestelltem Rechner und 100 Zeilen, in Chromium und WebKit (nicht auf einem iPhone). Die erste Fassung mit dem Übergang des Browsers verlor in Chromium einen Tipp währenddessen. Jetzt vergeht ein Abbild des alten Stands über dem neuen: Ein Tipp dabei öffnet die richtige Zeile, die Leseposition bleibt (höchstens 1 px Abweichung). Dauer rund 0,2 s. Das langsamste Bild brauchte in Chromium 17 ms, in WebKit ohne Grafikkarte 53 bis 71 ms. Beim Wechsel von Filter oder Ansicht wird nicht übergeblendet, das Kriterium dazu bleibt offen.
