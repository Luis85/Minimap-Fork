# Gemeinsamer Bauauftrag: Umbau der Zielarchitektur (#369) und App-Rahmen als Hülle (#357)

**Stand:** Vorschlag vom 25. Dezember 2026. Die Fragen Q228 bis Q233 am Ende sind offen; bis der Nutzer sie beantwortet, gilt für jeden Pull Request sein eigener Bauauftrag (Plan der Zielarchitektur, Abschnitt „Bauauftrag“; Plan des Rahmens, Entscheidungen 74 und 75).

Eine Orchestrator-Sitzung baut beide Vorhaben nebeneinander und hält an Meilensteinen. Dieses Dokument ist ihr Auftrag: Es steht für sich und nennt, wo alles liegt.

## Was gebaut wird

| | Umbau der Zielarchitektur | App-Rahmen als Hülle |
| --- | --- | --- |
| Pull Request | #369, Entwurf, Stufe `refinement` | #357, Entwurf, Stufe `refinement`, `ready-for-dev` |
| Branch | `feature/zielarchitektur-umbau-tickets` | `feature/app-rahmen-als-huelle` |
| Worktree | `.claude/worktrees/feature-zielarchitektur-umbau-tickets` | `.claude/worktrees/feature-app-rahmen-als-huelle` |
| Plan | [Zielarchitektur](zielarchitektur.md) (E1 bis E237, A1 bis A28) | `.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md` auf seinem Branch (Entscheidungen 1 bis 75, A1 bis A22) |
| Tickets | Tabelle „Tickets des Umbaus“ im Plan, in 20 Bereichen unter `.scratch/<bereich>/issues/` | `.scratch/oberflaechen-architektur/issues/` auf seinem Branch |
| Bausatz | 248 Tickets mit `ready-for-agent` (246 Aufgaben, 2 Fehler); nichts parkt | 54 Tickets mit `ready-for-agent` |
| Wo der Code liegt | Hauptprozess, `src/shared`, Vertrag, CLI; nur 3 Tickets nennen Dateien im Renderer | Renderer: Rahmen, Register, Kern-Erweiterungen der Oberfläche; kein Hauptprozess |
| Stand des Branches | folgt `main` | 329 Commits hinter `main`, noch kein Code |

Die zwei Vorhaben teilen wenige Dateien (Abschnitt „Geteilte Dateien“). Darum laufen sie nebeneinander.

## Integration: zwei Branches, der Rahmen folgt dem Umbau

- Jeder Pull Request behält Branch, Worktree und Akte. Beide bleiben Entwurf, bis ihr eigenes Inkrement gebaut ist.
- **Abgleich an jedem Meilenstein, in eine Richtung:** Der Orchestrator mergt `origin/main` in beide Branches und danach den Umbau-Branch in den Rahmen-Branch. Den Rahmen-Branch mergt er nie in den Umbau.
- Der Umbau geht zuerst nach `main`, der Rahmen danach. Die Beschreibung von #357 sagt das.
- Folge: Ein Ticket des Rahmens, das Code des Umbaus braucht, baut nach dem nächsten Abgleich. Ein Ticket des Umbaus darf keinen Code des Rahmens brauchen. Das trifft heute auf keins zu; erweiterungen/86 braucht nur den Entwurf aus Ticket 13 des Rahmens und liest ihn im Worktree des Rahmens.
- Konflikte eines Abgleichs löst der Orchestrator im Rahmen-Branch, nie durch Ändern des Umbau-Branches.

## Meilensteine

Ein Meilenstein nennt, was mindestens gebaut sein muss, bevor abgeglichen und berichtet wird. Freie Tickets späterer Meilensteine zieht der Lauf vor, wenn Schreiber frei sind und ihre Blocker erfüllt sind. Die Zahlen stammen aus der Simulation beider Bausätze (Stand `209d20c5d` und `c5fc91c2b`).

| # | Umbau (#369) | Rahmen (#357) | Voraussetzung | Endet mit |
| --- | --- | --- | --- | --- |
| M1 Sofort | 17 Tickets ohne offenen Blocker: das Projekt-Kit (Schritt 12), agenten-zugriff/37 und 58, mcp-server/18, sessions/94 und was daran hängt | Lauf 1, 13 Tickets: 76, dann 02; 03, 04, 07; Stufe 0 (16 bis 20); 73 bis 75 | keine | Abgleich; Bericht |
| M2 Ein Tor | 37 Tickets der Schritte 1 bis 4 bis zum Hypothesentest workflow-board/68 | Stufen 1 bis 3, 17 Tickets: 21 bis 28 und 30 bis 38 | #351 in `main`; für den Rahmen dazu das Gate-Urteil aus Ticket 15 (nach 12, 13, 14) | Halt nach workflow-board/68 (E97); Urteil „weiter oder parken“ (Ticket 39); Abgleich |
| M3 Kern und Schichten | 51 Tickets: Schritte 5 (Session-Kern), 6 (Harness 1 und 2), 7 (Einstellungen) und die sechs Tickets aus Schritt 4, die auf #333 warten | Stufe 4, 5 Tickets (40 bis 43, 72), dazu 29 nach app-rahmen/134 | Hypothese trägt oder der Nutzer entscheidet weiter; #333 und #352 in `main` für die Tickets, die sie nennen; Ticket 39 sagt „weiter“ | Abgleich; Bericht |
| M4 Bereiche | 104 Tickets: Schritte 8 (Harness 3 bis 7), 9 (übrige Bereiche in den Katalog) und 11 (HTTP und Remote Control) | Stufe 5, 17 Tickets: die Umzüge 45 bis 61; 45 bis 47 nach Ticket 44 | je Umzug: Regel „Umzug nach dem Umbau des Bereichs“ unten | Abgleich; Bericht |
| M5 Sonderrechte | 39 Tickets des Schritts 10 (Host-Dienste); erweiterungen/86 nach Ticket 13 des Rahmens | Stufen 6 und 7 und die Importe ohne Stufe: 62 bis 66 | 62 und 64 bis 66 verlassen `needs-info` mit dem Entwurf aus Ticket 13 | Abgleich |
| M6 Abschluss | volle Prüfung, `final-check`, Beschreibung; #369 wird bereit | nach dem Merge von #369: `main` mergen, volle Prüfung; #357 wird bereit | alle Tickets in der Prüfspalte | zwei bereite Pull Requests, #369 zuerst |

## Halte und Menschen

Die Sitzung hält nie als Ganzes. Ein Halt parkt nur, was an ihm hängt; das andere Vorhaben und freie Tickets laufen weiter.

| Halt | Wer | Was daran hängt |
| --- | --- | --- |
| Merge von #351 | sein Besitzer; die Sitzung fasst #351 nicht an | Umbau M2; Rahmen ab Ticket 21 (`src/shared/plugins/define.ts`) |
| Merge von #333 und #352 | ihre Besitzer | die Umbau-Tickets, die sie unter „Wartet auf“ nennen oder an einem solchen hängen: 77 an #333, 31 an #352 (Stand der Simulation) |
| Rahmen 12 (Terminal-Versuch), 13 (Entwurf), 14 (ADR), 44 (Invarianten der Sessions) | Sitzung mit dem Nutzer | Rahmen ab Stufe 1; 44 nur für 45 bis 47 |
| Rahmen 15 (Gate-Urteil) und 39 („weiter oder parken“) | der Nutzer urteilt | Stufen 1 bis 3; Stufen 4 bis 7 |
| workflow-board/68 (Hypothesentest, E97) | die Sitzung berichtet; scheitert er, entscheidet der Nutzer | Umbau ab M3 |
| Rahmen 01, 09, 11 und die Bibliothek (67, 69 bis 71) | der Nutzer | nichts aus dem Bausatz |

Die Sitzung schließt kein Ticket. Ein gebautes Ticket bekommt seine Haken und geht in die Prüfspalte; als Blocker zählt es innerhalb der Sitzung als erfüllt, sobald es in den Branch seines Pull Requests gemergt ist (für Blocker im anderen Branch: nach dem Abgleich).

## Schreiber und Worktrees

- Je Ticket ein Schreiber in einem eigenen Teil-Worktree: `npm run worktree:add -- --pr 369 <name>` oder `--pr 357 <name>`; der Schreiber betritt ihn mit `EnterWorktree` und seinem `path`. Fertig mergt der Orchestrator mit `npm run worktree:merge -- pr-<n>/<name>` in den Branch des Pull Requests.
- In einen Branch mergt immer nur der Orchestrator, ein Ticket nach dem anderen.
- **Zahl der Schreiber:** höchstens drei je Pull Request, zusammen höchstens sechs, und nur mit getrennten Dateien. Vor jeder Welle misst die Sitzung freien Speicher und Kerne (`AGENTS.md`, „Resource budget“: je Schreiber etwa 2 GB und 2 Kerne, ein Viertel des Speichers bleibt frei) und nimmt weniger, wenn das Budget kleiner ist. Gemessen am 25. Dezember: 63 GB, davon 21 GB frei, 22 Kerne; das trug in dem Moment zwei Schreiber.
- Gruppen eines Bereichs bauen nacheinander, Bereiche nebeneinander (wie im Bauauftrag des Umbaus).
- Je Ticket die schnelle Schleife (`check:fast`, E2E `--affected`, `quality:change`); `npm run check:push` vor jedem Push. Die teuren Läufe stehen am Ende jedes Meilensteins hintereinander, nicht nebeneinander, und in der CI.

## Geteilte Dateien

| Datei | Wer zuerst | Regel |
| --- | --- | --- |
| `src/shared/plugins/define.ts` | Umbau (`operations`, `calls`) | Der Rahmen ergänzt `views` und `replaces` nach dem Abgleich (Tickets 21, 30) |
| die vier Listen der Erweiterungen (`src/shared/plugins/index.ts`, `contracts.ts`, `src/main/ipc/plugins/index.ts`, `src/renderer/src/plugins/index.ts`) und `scripts/quality/plugin-removal.json` | beide | Rahmen 26 trägt 15 feste Erweiterungen ein. erweiterungen/59 ersetzt die Listen am Ende des Umbaus durch erzeugte Verzeichnisse (E182); nach dem Abgleich erzeugt der Rahmen sie neu |
| `src/shared/settings.ts` (`sidebarTabs`, `ribbonOrder`) | Umbau: app-rahmen/134 | Rahmen 29 öffnet das Schema am neuen Ort, nach dem Abgleich |
| Bereich Einstellungen (`components/settings`, `settings/settings-sections.ts`) | Umbau: app-rahmen/121 | Rahmen 53 zieht danach um |
| `src/renderer/src/frame/plugin-slots.ts`, `PluginSlots` | Umbau: erweiterungen/86 (`studioFrame`, `openQuestion`) | Rahmen 62 nimmt die übrigen Plätze nach Maß |
| `src/shared/contract/stored-layout.ts` | Rahmen 34 | Der Umbau ordnet das Layout als fensterprivat ein und ändert die Datei nicht |
| `src/shared/agent-api/view.ts` (`viewSubjectSchema`) | Umbau | Öffnet Rahmen 34 Felder und Seiten, führt der Rahmen die Menge der Subjekte nach |
| erzeugte Typen von `packages/extension-api` | keiner | nach jedem Abgleich neu erzeugen |
| `docs/architecture.md`, `GLOSSARY.md`, `docs/breaking-changes.md`, `docs/howto/neue-kern-erweiterung.md` | beide | je Ticket nur der eigene Absatz; Konflikte löst der Abgleich im Rahmen-Branch |
| `docs/adr/` | beide | Nummer erst beim Schreiben vergeben; die ADRs des Umbaus beginnen bei `0054` |

Zwei Listen heißen „Erlaubnisliste“: `tests/lint/core-glieder-erlaubt.ts` gehört dem Umbau (Schritt 10), die Liste der Importe des Rahmens aus Ticket 17 dem Rahmen. Kein Schreiber leert die andere.

## Regeln zwischen den Vorhaben

1. **Neue Oberfläche des Umbaus liegt im Ordner ihres Bereichs.** Kein Umbau-Ticket legt einen neuen Import in `components/frame`, `frame/`, `App.vue`, `ui`, `start`, `setup`, `search` oder `extensions` an. Die Listen aus Stufe 0 des Rahmens dürfen nur schrumpfen; ein neuer Import ließe `quality:change` nach dem Abgleich scheitern.
2. **Umzug nach dem Umbau des Bereichs.** Ein Umzug der Stufe 5 (Rahmen 45 bis 61) beginnt erst, wenn kein offenes Umbau-Ticket mehr Dateien dieses Bereichs im Renderer ändert und der Abgleich danach gelaufen ist. Der Orchestrator stellt das vor der Welle fest: Er liest die offenen Umbau-Tickets des Bereichs. Fest steht: Rahmen 53 nach app-rahmen/121.
3. **Kennungen:** ein Präfix je Bereich, der zugleich die Kennung der festen Kern-Erweiterung ist (E146). Rahmen 26 legt die Erweiterungen `sessions`, `board`, `settings` und die übrigen als Hülle der Oberfläche an; die Operationen bleiben, wo der Umbau sie hinlegt (E192).
4. **Einstellungen:** Die Schicht bleibt im Kern; die Erweiterung `settings` des Rahmens ist nur die Seite (E147).
5. **Rahmen 21 baut erst, wenn #351 in `main` liegt** und abgeglichen ist.

## Was die Sitzung nicht tut

- Kein Ticket schließen, keinen Pull Request bereit setzen vor M6, nichts mergen nach `main`.
- #351, #333, #352 und andere fremde Pull Requests nicht anfassen.
- Keine Geschichte umschreiben; nur die zwei eigenen Branches und ihre Teil-Branches pushen.
- Keine Entscheidung treffen, die der Plan nicht trägt: Sie parkt das Ticket mit `needs-info` und fragt am Meilenstein.

## Nachzuführen in #357 (noch nicht geschrieben)

Der Branch von #357 ist unberührt. Sagt der Nutzer ja zu Q233, schreibt der erste Schritt der Sitzung oder diese Vorbereitung:

- Plan des Rahmens: eine Entscheidung 76, die 74 und 75 um diesen Bauauftrag ergänzt (gemeinsame Sitzung, Abgleich, Reihenfolge der Merges).
- Tickets: „Wartet auf“ in 21 (#351 in `main`), 29 (app-rahmen/134), 53 (app-rahmen/121); Hinweise in 26 (erweiterungen/59), 34 (`viewSubjectSchema`) und 62 (erweiterungen/86).
- Beschreibung von #357: der Satz zur Reihenfolge der Merges und der Verweis hierher.

## Offene Fragen an den Nutzer

- **Q228 Integration:** zwei Branches, der Rahmen folgt dem Umbau mit einem Abgleich je Meilenstein, der Umbau geht zuerst nach `main`. Die Alternative wäre ein gemeinsamer Branch.
- **Q229 Meilensteine:** M1 bis M6 wie oben; freie Tickets späterer Meilensteine darf der Lauf vorziehen.
- **Q230 Halte:** Die Sitzung hält nie als Ganzes. Das ändert E110 (Halt zwischen zwei Phasen) und Entscheidung 75 des Rahmens (ein Lauf endet vor jedem Ticket, das eine Person braucht).
- **Q231 Schreiber:** bis zu drei je Pull Request, zusammen sechs, nach gemessenem Budget; heute steht im Plan „höchstens vier“.
- **Q232 Umzüge:** Stufe 5 des Rahmens je Bereich erst nach dem Umbau dieses Bereichs; 53 nach app-rahmen/121, 29 nach app-rahmen/134.
- **Q233 Schreiben in #357:** Diese Vorbereitung führt Plan, Tickets und Beschreibung von #357 nach, wie oben genannt.
