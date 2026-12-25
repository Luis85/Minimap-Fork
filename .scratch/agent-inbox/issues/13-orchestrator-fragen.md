---
stage: verify
---

# 13: Fragen des Orchestrators (Journey G)

**What to build:** Der Orchestrator des Autopilots fragt über die Inbox; Minimap hält seine Session an und setzt sie mit der Antwort per `claude --bg --resume` fort.

**Type:** task

**Blocked by:** 09, 11, always-on-agents/04

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q5, Q16, MI-19. Clickdummy: [`prototype/agent-inbox/`](../prototype/agent-inbox/README.md)

## Entscheidungen

2026-12-23, vom Nutzer entschieden (PR #348, erweiterungen/40): Die Frage kommt über das Ticket, nicht über ein Werkzeug der Inbox. Grund: Eine Session des Autopiloten hat keinen Zugang zur Inbox, und Nachrichten der Fassung 2 (`ask_human`) nennen keine Session.

1. Der Agent schreibt unter `## Comments` eine Zeile `**Frage:**` (`QUESTION_LINE`) mit der Frage und beendet seinen Zug. Den Satz dazu hängt der Start an den Auftrag, wie `headlessNote` ohne Fenster; die Vorlagen und `fixtures/prompts/` bleiben unverändert. Der Text der Frage reicht vom Marker bis zur nächsten Leerzeile.
2. Der Wächter sieht die neue Zeile an einem offenen Lauf mit Session und stellt die Frage über einen Beitrag der Inbox (wie `decisionWaits`). Ticket, Start, Session und Worktree kommen aus dem Lauf, nie aus dem Ticket oder einer Nachricht.
3. Die Inbox veröffentlicht sie über ihren Koordinator als `question` von `agent:minimap-autopilot` an `human:owner`, mit Ticketverweis und festem `idempotencyKey` je Lauf und Zeile, und meldet danach den Lauf im Speicher an. Ein Absturz dazwischen führt beim nächsten Lesen zu derselben Frage, nie zu einer zweiten.
4. Der Speicher füllt den Port `AutopilotQuestionRuns` nach dem Muster von `decision-store.ts`, in eigener Datei.
5. Solange die Frage offen ist, gilt der Lauf als *wartet auf Entscheidung* (`deciding`), auch in der Warteschlange. `questionSeen` steigt mit der gestellten Frage; eine weitere Zeile ist eine weitere Frage.
6. Lässt sich die Frage nicht stellen (Inbox aus, Ordner ohne beschreibbare Inbox, ohne Fenster), endet der Lauf wie bisher als *Frage offen*.
7. Wird die Frage verworfen, endet das Warten ohne Fortsetzen; der Lauf gilt als *braucht dich*.
8. Ging die Antwort sicher nicht hinaus, steht der Grund am Lauf (cli-aufrufe/57), auf demselben Weg wie bei Entscheidungen (cli-aufrufe/53).
9. „Zur Frage“ steht im Dialog „Autopilot“ an der Zeile des wartenden Tickets und öffnet das Gespräch der Inbox. Das Kriterium unten sagt *braucht dich*; seit Q94 heißt der Zustand *wartet auf Entscheidung*, im selben Ton.

## Abnahmekriterien

- [x] Schreibt der Orchestrator eine `question`, erscheint sie als Attention-Item; die freie Session wird angehalten (Q16).
  - Beleg: test · E2E `09/autopilot-fortsetzen`: 2 Fälle bestanden, die Frage steht unter „Was dich braucht“ · 08114607d
- [x] Die Antwort setzt genau diese Session mit `claude --bg --resume <id> "<Antwort>"` fort; das Ticket gilt bis dahin als wartend, nicht als *hängengeblieben* (MI-19).
  - Beleg: test · E2E `09/autopilot-fortsetzen` prüft die Argumente von `claude` · 08114607d
  - Beleg: test · `watcher-questions.test.ts` „fragt mit den Angaben des Laufs, und der Lauf wartet schon in derselben Lesung“ grün in der CI · 08114607d
- [x] Der Dialog „Autopilot“ zeigt das Ticket als *braucht dich* mit „Zur Frage“.
  - Beleg: screenshot · ![Dialog Autopilot](assets/13-zur-frage-1.png) · 08114607d
- [x] Eine Frage aus einer echten Zeile `**Frage:**` läuft durch Wächter, Veröffentlichung, Speicher und Koordinator bis zum Fortsetzen; kein Teil dazwischen ist von Hand geschrieben.
  - Beleg: test · `autopilot-question-path.test.ts` „trägt die Zeile aus dem Ticket bis zur fortgesetzten Session, über einen Neustart, mit genau einer Antwort“ grün in der CI · 08114607d
- [x] Zweimal gelesen oder nach einem Neustart entsteht keine zweite Frage, und die Antwort geht genau einmal hinaus.
  - Beleg: test · `autopilot-question-path.test.ts` „stellt nach einem Abbruch zwischen Veröffentlichung und Anmeldung dieselbe Frage, nie eine zweite“ grün in der CI · 08114607d
- [x] Bei abgeschalteter Inbox endet der Lauf wie bisher als *Frage offen*.
- [x] e2e mit Ersatz-`claude`: Frage, Antwort, Session läuft weiter.
  - Beleg: test · `watcher-questions.test.ts` „ohne Inbox endet der Lauf wie bisher mit „Frage offen““ grün in der CI · 08114607d

## Comments

- PR20 enthält keinen Autopilot-Wächter, Laufdatenspeicher und keinen Dialog „Autopilot“. Der geprüfte Stand in feature/always-on-agents (47267256) liefert createRunsStore.runs/update, eine Session-ID pro Lauf und das offene Ergebnis needs-you. Der dortige Abgleich stuft gestoppte Sessions derzeit als hängengeblieben ein. Eine spätere Einbindung muss die vertrauenswürdige Zuordnung zur Frage beim Lauf speichern, die Haltephasen offen lassen und die vorhandene Inbox-Verknüpfung im Dialog anzeigen. Der fremde Branch wurde nicht gemergt.
- Der optionale Port verknüpft einen bekannten Lauf mit Ticket, Checkout, Session und Frage. Nur mit entsprechender Autorität, reserviertem Hintergrundzugang und bestätigtem Stopp setzt er dieselbe Session fort. Die Antwort wird aus einer ausdrücklichen Nutzeraktion vorgemerkt und muss als passende, dauerhafte Antwortdatei vorliegen. Ohne Autopilot-Port bleiben Fragen in PR20 les- und beantwortbar, ohne einen Prozess anzuhalten oder fortzusetzen.
- Unit- und E2E-Fälle verwenden einen Laufdatenspeicher und Claude als Ersatzteile. Ein echter Hintergrund-Resume mit Antwort bleibt gemäß Spike 03 unbestätigt.
- Der erste integrierte Lauf von `npm run check` endete bei der Typprüfung. `tests/fakes/autopilot-questions.ts(22,46): error TS2769: No overload matches this call.` Valibot leitete für die ID-Transformation `unknown` als Eingabetyp ab. Folgefehler bei `(48,11): error TS2322`: `Type 'unknown' is not assignable to type 'AttachId | undefined'.` Die Transformation nimmt jetzt ausdrücklich einen `string` an.

- Der integrierte ESLint-Lauf meldete im Phasenwechsel drei fehlende Fälle (resuming, resumed, uncertain). Die drei Phasen sind jetzt ausdrücklich ohne weitere Aktion behandelt.

- Der gezielte Fake-Lauf wartete zu lange auf die Übergabe. Das Testprofil meldet den freien Orchestrator erst nach dem Öffnen der Inbox, damit das Session-Raster ihn vorher nicht anhängt. Die beiden Wartebedingungen melden nun getrennt Anhalten und Fortsetzen.
- Der wiederholte Fake-E2E blieb bei „Der freie Orchestrator hielt nicht an.“ stehen. Das Raster hatte zuvor für die gemeinsam verwendete Session `00000000-0000-4000-8000-000000000001` ein erfolgloses Anhängen gemeldet („Keine kurze ID“). Der Fall verwendet jetzt eine eigene Session mit Transkript und kanonischem Arbeitsordner. Die Ersatz-CLI meldet den abgeschlossenen Turn als `state: done` ohne `status: idle`, sodass der bestehende Prüfpfad die freie Session erkennt. Der gezielte Fake-Lauf bestand auf Windows (1/1). Er prüft Halten, die verknüpfte Frage, die Antwort als einzelnes CLI-Argument und die fortgesetzte Session.

- Journey G mit gezielt injiziertem Ersatz für den Autopilot-Laufbestand bestanden. Der produktive Wächter und sein Dialog liegen auf dem separaten Autopilot-Branch; ihr Anschluss bleibt offen.

- Nachprüfung auf `427124dc`: Fake-E2E 44 hielt den bekannten Ersatzlauf an, übergab die Antwort ohne Konfigurationsflags und bestätigte dieselbe Session (`run-n1VuMQ`). Ein gesonderter Live-Lauf bestätigte denselben UUID-Pfad im gebauten Adapter. Die produktive Laufanbindung und „Zur Frage“ im Autopilot-Dialog hängen weiterhin von `always-on-agents/04` ab.

- Nach dem Zusammenführen mit PR20 bestand der gezielte Fake-Lauf (`run-kaXUJO`). Im gemeinsamen Lauf (`run-5KAaXJ`) blieb der Lauf auf `active`, während der Renderer die Hintergrundsession automatisch anzuhängen versuchte. `syncWithSessions` meldet Hintergrundsessions auch bei ausgeblendetem Raster zum Anhängen an. Reserviert das Terminal den Zugang zuerst, lässt die Autopilot-Lease den Lauf bewusst unangetastet. Beim Anschluss des produktiven Wächters muss die Reservierung für bekannte freie Orchestrator-Sessions mit dem automatischen Anhängen abgestimmt werden.

- 2026-12-13, Der Fake-Lauf 44 blieb auf active, ein isolierter Basislauf bestand. `48313632c` hält die eigens präparierte Session im Testprofil aus dem Raster und wartet auf die freie Hintergrundsession, bevor die Frage atomar veröffentlicht wird. Der gezielte Test bestand. Diese Fixture belegt die freie Reservierung. Die Koordination des produktiven Orchestrators bleibt offen.

- 2026-12-24 (PR #348, `08114607d`): `CI grün` (https://github.com/MichaelKayos/Minimap/actions/runs/51477096964), `npm run check:push` und `npm run quality:change` ohne Befund.

  Der Dialog sagt *wartet auf Entscheidung* statt *braucht dich* (Entscheidung 9). Eine unabhängige Prüfung fand 12 Punkte, alle behoben; dazu eine Schreibsperre, die eine beendete Inbox behielt (`b2aa89dd5`, zuvor rot in der CI auf `34386c59d`: https://github.com/MichaelKayos/Minimap/pull/348).

  Nur mit Ersatz-`claude` geprüft. Von Hand zu prüfen: eine echte Rückfrage mit dem echten Claude, einmal ohne und einmal mit offenem Terminal der Session.

  Grenzen:
  - Eine Antwort schließt ein offenes Terminal der Session. Steht dort ein Entwurf oder tippt der Nutzer, wartet Minimap.
  - Hält Minimap einen Tastendruck fälschlich für einen Entwurf und das Terminal wird gleich danach geschlossen, wartet der Lauf, bis der Nutzer die Session öffnet und etwas sendet.
  - Endet der Lauf vor der Antwort, steht an der Frage „Nicht zugestellt: Der Lauf ist zu Ende.“
  - Verbirgt ein Branchwechsel die Unterhaltung etwa 30 s, gilt die Frage als verworfen.

- 2026-12-25 · Fehler B aus der Prüfung mit echtem Claude: [62](62-antwort-erreicht-die-echte-session-nicht.md).
