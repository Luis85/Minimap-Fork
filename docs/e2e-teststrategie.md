# E2E-Teststrategie: Jobs, Use Cases, Journeys

Stand: 14. Dezember 2026, nach der Grilling-Session vom selben Tag. **Zielbild, Migration läuft** (Plan [`.scratch/technik/specs/e2e-journeys.md`](../.scratch/technik/specs/e2e-journeys.md), technik/205 bis 219). Bis ein Job umgezogen ist, gelten für seine Fälle unter `tests/e2e/fake/` der alte Aufbau ([electron-testing.md](electron-testing.md)) und das Rezept [E2E-Fall](howto/e2e-fall.md). Neue Journeys schreibt man nach dem Rezept [E2E-Journey](howto/e2e-journey.md); das Gerüst steht seit technik/205.

## Ziel

Die E2E-Suite prüft, ob Minimap die Aufgaben seiner Nutzer erledigt. Sie testet ganze Wege durch die App, so wie ein Entwickler sie geht, mit echten Fenstern, Preload, IPC, Dateisystem, Terminal und Fokus. Dabei beantwortet sie zwei Fragen:

1. **Funktion:** Kommt der Nutzer vom Auslöser zu dem Ergebnis, das er wollte?
2. **Integration:** Spielen Oberfläche, Vertrag, Hauptprozess, Ports und Betriebssystem dabei zusammen?

Die Abdeckung des Codes (Coverage, CRAP, Mutationen) bleibt Sache der Unit- und Komponententests (`npm test`, [ADR 0010](adr/0010-komponententests-mit-happy-dom.md)). E2E misst keine Coverage und gleicht fehlende Coverage nicht aus ([ADR 0022](adr/0022-e2e-prueft-journeys-nach-jobs.md)).

## Begriffe

| Begriff | Was es ist | Im Code |
| --- | --- | --- |
| **Job** (Job to be done) | Eine Aufgabe, für die ein Entwickler Minimap einsetzt. Sie steht als Job-Story da: „Wenn …, will ich …, damit …“. Ein Job hängt nicht an Ansichten oder Tickets. | ein Ordner `tests/e2e/jobs/<NN>-<job>/` mit `job.md` |
| **Use Case** | Ein abgegrenzter Weg, den Job zu erledigen, mit Auslöser und Ergebnis. | eine Datei `<use-case>.e2e.mjs`, ein `test.describe('<Job> › <Use Case>')` |
| **Journey** | Ein Durchlauf eines Use Case mit fester Ausgangslage, vom Auslöser bis zum sichtbaren Ergebnis. | ein `test(…)`, benannt nach dem Ergebnis |
| **Schritt** | Eine Handlung des Nutzers und das, was er danach sieht. | ein `test.step(…)` mit mindestens einem `expect` |

Die Stufen (`fake`, `real`, `sprache`, `englisch`) bilden eine zweite, unabhängige Achse. Sie sagen, *womit* eine Journey läuft (ersetzte oder echte Plattform, Sprache), nicht *was* sie prüft. Die Begriffe stehen auch im [Glossar](../GLOSSARY.md) unter „Für Entwickler“.

## Was eine Journey verdient

Ein Ablauf wird zur Journey, wenn alle vier Bedingungen gelten:

1. **Job:** Er gehört zu einem Job aus dem Katalog und beginnt bei einem Auslöser, den ein Nutzer setzt: Klick, Taste, Menü, Ziehen, eine Datei von außen oder eine Session von außen.
2. **Grenze:** Er überquert mindestens eine Grenze, die Unit- und Komponententests nicht erreichen: Fenster und Fokus, Preload und IPC, Dateisystem und Dateiwächter, PTY, Menüs und Dialoge des Systems, Neustart.
3. **Ergebnis:** Er endet bei einem Ergebnis, das der Nutzer wahrnimmt: Text oder Zustand im Fenster, eine Datei auf der Platte, Eingabe in der PTY, ein Fenster mehr oder weniger.
4. **Neu:** Keine andere Journey prüft dieselben Grenzen auf demselben Weg.

Alles andere gehört eine Ebene tiefer. Varianten, Grenzwerte, Fehlertexte, Sortierungen und Zustandslogik prüfen Unit-Tests. Darstellung und Bedienung einer Ansicht prüfen Komponententests. Ein Fehlerfall wird nur dann zur Journey, wenn der Fehler selbst über eine Grenze kommt, etwa bei einer schreibgeschützten Datei oder einem scheiternden `claude attach`.

## Aufbau einer Journey

- **Größe:** Je Use Case gibt es eine Journey für den Hauptweg. Dazu kommen höchstens drei Abzweige, und nur solche, die eine andere Grenze überqueren. Eine Journey hat höchstens zwölf Schritte und 120 s Zeit (`test.setTimeout`). Braucht sie mehr, ist der Use Case zu groß geschnitten.
- **Titel:** Der `describe` heißt `<Job> › <Use Case>`. Eine Journey heißt nach ihrem sichtbaren Ergebnis, etwa „Wartende Session steht vorn und öffnet sich im Vollbild“. Die Job-Story in Ich-Form steht nur in `job.md`. Mit `MINIMAP_E2E_GREP=<Job>` laufen alle Journeys eines Jobs.
- **Ausgangslage:** Jede Journey stellt ihre Ausgangslage selbst her und baut auf keine andere Journey. Die Schritte innerhalb einer Journey bauen aufeinander auf. Alle Journeys einer Stufe teilen eine App und ein Profil. Das Beispielprojekt Nordlicht (`seedFixtures`) gilt für alle. Was ein Job darüber hinaus braucht (Worktrees, Chats, Tickets), legt `jobs/<NN>-<job>/ausgangslage.mjs` in `beforeAll` an und stellt es in `afterAll` zurück. Was eine Journey auf der Platte ändert, stellt ihr `afterEach` wieder her.
- **Schritte in Nutzersprache:** Der Titel eines Schritts sagt, was der Nutzer tut („Ticket in die Spalte *In Arbeit* ziehen“). Sein `expect` sagt, was der Nutzer danach sieht. Kein Schritt ist ohne `expect`.
- **Nutzersicht beim Finden:** Elemente findet die Journey mit `byRole(rolle, name)` aus `tests/e2e/support/harness.mjs` (auf Playwrights `getByRole` aufgesetzt) oder über sichtbaren Text aus dem deutschen Katalog. CSS-Klassen und XPath sind nur erlaubt, wo es keinen zugänglichen Namen gibt, und dann mit einem Kommentar, der die Lücke nennt. Eine ESLint-Regel für `tests/e2e/jobs/**` prüft das.
- **Ergebnis an der Grenze prüfen:** Gibt es eine Wirkung jenseits des Bildschirms, prüft sie der letzte Schritt: Inhalt der Datei, Eingabe in der PTY (Mitschrift des nachgebauten `attach`), Zahl der Fenster.
- **Hauptprozess nur über den Treiber:** `host.*` aus `tests/e2e/support/driver.mjs`, wie bisher (technik/83, 106).
- **README-Bilder:** Die Journeys, die durch die gezeigte Ansicht laufen, machen sie mit `readmeShot(name)`. Die Hilfe wirkt nur mit `MINIMAP_E2E_SCREENSHOTS`.

## Job-Katalog

Der Katalog ist aus [PRODUCT.md](../PRODUCT.md) („Product Purpose“, „Operating Context“) und [user-flows.md](user-flows.md) abgeleitet. Die Use Cases schneidet das Ticket des Jobs in seiner `job.md`. Die Spalte „heute“ nennt die Dateien unter `tests/e2e/fake/`, die das Ticket des Jobs einordnet.

| Nr. | Job | Job-Story | heute | Ticket |
| --- | --- | --- | --- | --- |
| 01 | Projekt aufnehmen | Wenn ich an einem Projekt arbeiten will, will ich es in Minimap öffnen und einrichten, damit ich Dateien, Sessions und Backlog an einem Ort habe. | 01, 20, 21 | technik/207 |
| 02 | Sehen, wo ich gebraucht werde | Wenn mehrere Sessions laufen, will ich auf einen Blick sehen, welche mich braucht, damit ich dort weitermache. | 02, 17, 22, 22b | technik/208 |
| 03 | Mit einer Session arbeiten | Wenn ich einem Agenten etwas sagen will, will ich seine Session öffnen und tippen, damit er weiterarbeitet. | 05, 07, 15, 19, 69 | technik/209 |
| 04 | Projektdateien lesen und ändern | Wenn ich Code oder Specs prüfen will, will ich Dateien sehen und kleine Änderungen speichern, ohne fremde Änderungen zu überschreiben. | 03, 08, 10, 11, 13, 23-html-vorschau | technik/210 |
| 05 | Agenten Kontext geben | Wenn ein Agent eine Datei kennen soll, will ich sie ihm übergeben, ohne den Pfad zu tippen. | 12, 30 | technik/206 (Pilot) |
| 06 | Nebeneinander arbeiten | Wenn ich zwei Dinge zugleich brauche, will ich sie nebeneinander öffnen und die Anordnung behalten. | 14 bis 14f, 16, 29, 31-workspace-ansichten | technik/211 |
| 07 | Backlog steuern | Wenn ich Arbeit planen und verteilen will, will ich Features und Tickets anlegen, verschieben und daran Sessions starten. | 04, 04b, 04c | technik/212 |
| 08 | Parallel in Worktrees arbeiten | Wenn mehrere Agenten gleichzeitig ändern, will ich jedem einen eigenen Worktree geben und ihn danach aufräumen. | 23-worktrees, 24-board-worktrees, 25-worktree-aufraeumen | technik/213 |
| 09 | Agenten koordinieren | Wenn Agenten aufeinander warten, will ich ihre Nachrichten sehen und beantworten. | 40 bis 46 | technik/214 |
| 10 | Etwas finden | Wenn ich weiß, was ich suche, aber nicht wo, will ich es mit einer Suche öffnen. | 18, 32-suche, 32-suche-text, 32b | technik/215 |
| 11 | Eine Shell nutzen | Wenn ich selbst einen Befehl ausführen will, will ich eine Shell im Projekt öffnen. | 25-shell-neuladen, 26, 27, 28, 31-shell-start-widerrufen | technik/216 |
| 12 | Nichts verlieren | Wenn ich ein Fenster oder die App schließe, will ich, dass laufende Arbeit und ungespeicherte Änderungen erhalten bleiben. | 06, 24-absturzberichte | technik/217 |

**Schutz** ist kein eigener Job, sondern eine Eigenschaft der Wege. Dass Links und Programme aus dem Projekt nachfragen und die HTML-Vorschau abgeschottet ist, prüfen Journeys in den Jobs 03 und 04.

## Was keine Journey ist

| Art | Ort | Läuft |
| --- | --- | --- |
| **Eigenschaften:** Prüfungen mit echtem Electron, aber ohne Auslöser durch den Nutzer: Last (zehn und zwanzig Kacheln, 5 MB Ausgabe), Schema `app://` mit CSP, Diagnose und Startprotokoll, „weniger Bewegung“. technik/218 ordnet dafür 05b, 05c, 09 und 23-app-schema ein | `tests/e2e/eigenschaften/` (technik/218) | Stufe `fake`, bei jedem Pull Request |
| Echte Plattform, echte PTY | `tests/e2e/real/start.e2e.mjs` bleibt eine Datei; Titel `<Job> › <Use Case>` und Schritte nach dieser Strategie (technik/205) | Stufe `real` |
| Sprache über einen Neustart, englische Oberfläche | `tests/e2e/sprache/`, unverändert | Stufen `sprache`, `englisch` |
| Messungen (Latenz, Inbox-Last) | `tests/e2e/messen/`, unverändert | auf Verlangen |
| Vertragsprüfung (`checkOutgoing`) | `tests/e2e/run.mjs` | unter jeder Stufe |

Nach `eigenschaften/` kommt nur, was keinen Auslöser durch den Nutzer hat. Alles mit Auslöser ist eine Journey oder gehört nach unten.

## Ersatzteile und Grenzen

Die Stufe `fake` ersetzt Plattform und Claude Code (`tests/fakes/`, `tests/e2e/fixtures/`). Echt sind Fenster, Preload, IPC, Vertrag, Dateisystem, Dateiwächter und das Agent SDK über die synthetischen Sessions. Baut das Ergebnis einer Journey auf andere als die üblichen Ersatzteile, nennt ein Kommentar über `test(…)` sie, etwa „Eingabe kommt im nachgebauten `attach` an“. Was nur mit echtem `claude` oder echter PTY prüfbar ist, gehört in die Stufe `real`.

## Laufzeit und Stabilität

- Kein `pause` und kein festes Warten, sondern `expect(…)` (bis 10 s) und `waitUntil(…)`.
- `retries: 0` bleibt. Eine Journey, die zweimal in zehn Läufen scheitert, kommt in `test.fixme`, mit Ticketnummer im Kommentar darüber. Eine ESLint-Regel prüft die Nummer.
- Budget: Die Stufe `fake` dauert am Ende je System und Shard höchstens 10 % länger als der Grundwert, den technik/205 aus den letzten CI-Läufen misst. Grundwert (technik/205): Dauer des Schritts „Prüfe Electron und erzeuge README-Screenshots“ (`run.mjs --screenshots --shard=<i>/3`, also die Stufe `fake` ohne Bau und Installation) im Workflow `electron-e2e.yml`, Median aus den fünf letzten grünen Läufen vom 14. Dezember 2026 (49238666390, 49241850013, 49248967691, 49255943532, 49274939481). Auf `main` gab es keinen grünen Lauf, der Workflow läuft dort nur von Hand; gemessen sind darum Läufe aus Pull Requests gegen `main`. technik/219 misst auf dieselbe Weise nach.

  | System | Teil 1/3 | Teil 2/3 | Teil 3/3 |
  | --- | --- | --- | --- |
  | Windows | 4,5 min | 3,1 min | 3,1 min |
  | macOS | 4,9 min | 3,2 min | 3,8 min |

## Mechanik

| Heute | Danach |
| --- | --- |
| `fakeSpecs` in `tests/e2e/playwright.config.mjs` findet nur `fake/*.e2e.mjs` | dazu `jobs/**/*.e2e.mjs` und `eigenschaften/*.e2e.mjs`; `fake/` fällt mit technik/219 weg |
| Hilfen unter `tests/e2e/fake/support/` | unter `tests/e2e/support/` (erledigt mit technik/205) |
| `minimumPassed.fake = 80` in `tests/e2e/run.mjs` | Untergrenze mit Puffer: jedes Ticket eines Jobs setzt sie auf 90 % der im Lauf bestandenen Fälle und Journeys (plattformabhängig übersprungene Fälle, ungleiche Shards); technik/219 setzt die endgültige |
| drei Teile je System in CI (`--shard=<i>/3`) | bleibt; Playwright teilt nach Dateien |
| Rahmen `nordlicht()` mit festem Titel der Gruppe | Rahmen bleibt, die Titel darunter sind `<Job> › <Use Case>` |
| 45 s je Fall | 120 s je Journey |
| „Was die Suite prüft“ in `electron-testing.md` als Fließtext | je Job eine `job.md`; `electron-testing.md` verweist darauf (technik/219) |

## Migration

Das Ticket eines Jobs ordnet jeden Fall seiner Dateien unter `tests/e2e/fake/` genau einer Kategorie zu und führt das als Tabelle im Ticket (Fall → Kategorie → Ziel):

1. **Schritt einer Journey:** Der Fall prüft eine Grenze auf dem Weg eines Use Case. Ziel ist der Titel der Journey.
2. **Nach unten:** Der Fall prüft nichts, was eine Grenze überquert. Das Ticket schreibt den Unit- oder Komponententest selbst, bevor es den Fall löscht. Ziel ist der Pfad des Tests.
3. **Streichen:** Eine Journey oder ein Test darunter prüft dasselbe schon. Ziel ist die Journey oder der Test.

Jede alte Datei gehört genau einem Ticket (Spalte „heute“ im Katalog, technik/218 für 05b, 05c, 09 und 23-app-schema). Passt ein Fall zu einem anderen Job, schreibt das Ticket die Journey in dessen Ordner, wenn es ihn schon gibt. Sonst bleibt der Fall unter `tests/e2e/fake/` stehen, und ein Kommentar im Ticket dieses Jobs übergibt ihn dorthin. Ein Job zieht erst um, wenn alle seine Fälle zugeordnet sind. Die alten Dateien löscht man im selben Commit wie die neuen Journeys. Die Stufe läuft in jedem Zwischenstand grün.

Reihenfolge: Erst das Gerüst (technik/205), dann der Pilot, Job 05 (technik/206). Der Pilot hält nach seiner `job.md` an, bis der Nutzer zustimmt. Danach arbeiten höchstens drei Writer parallel je einen Job ab, jeder in seinem eigenen Worktree. Die Use Cases schneidet jeder Agent selbst; geprüft wird das in der Prüfspalte. Ändert ein Ticket eine gemeinsame Datei (`fixtures.mjs`, `shared.mjs`, `driver.mjs`, `run.mjs`), nennt es das im Ticket, und solche Tickets werden nacheinander gemergt.

## Fertig, wenn

- jeder Job des Katalogs eine `job.md` hat und jeder Use Case darin mindestens eine Journey für den Hauptweg,
- jeder alte Fall zugeordnet ist (1, 2 oder 3) und `tests/e2e/fake/` nicht mehr existiert,
- `npm run test:e2e` alle Stufen grün durchläuft, unter Windows und macOS in CI, innerhalb des Budgets,
- das Rezept [E2E-Journey](howto/e2e-journey.md) die Pilot-Journey als Beispiel nennt und [E2E-Fall](howto/e2e-fall.md) entfällt,
- dieses Dokument den Ist-Zustand beschreibt und nicht mehr das Zielbild.
