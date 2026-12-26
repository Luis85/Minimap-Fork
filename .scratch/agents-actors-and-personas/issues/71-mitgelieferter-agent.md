---
stage: build
---

# 71: Der mitgelieferte Agent antwortet im Composer

**What to build:** Der mitgelieferte Agent als Daten im Paket der App mit Laufzeit (`tick`, Journal, Ausführer) antwortet im Composer, ohne Big-Brain aus Vorlagen und mit Big-Brain über einen Gedanken auf einem Anbieter, und liest dafür `view.show` über die Agenten-API.

**Type:** task

**Blocked by:** 69, 70, agenten-zugriff/05, agenten-zugriff/07, agenten-zugriff/14, agenten-zugriff/15

**Status:** ready-for-agent

## Abnahmekriterien

- [x] Module `src/shared/agents/` (rein) und `src/main/agents/` mit Grenzen in fallow und ESLint; kein anderer Bereich importiert sie.
  - Prüfung: standard · `npm run quality:change` ohne neuen Befund · manual
  - Beleg: befehl · Zonen `agents-shared` und `agents-main` in .fallowrc.jsonc, Regel in eslint.config.js; nur der Zusammenbau importiert sie; `quality:static` grün; CI-Lauf 51837270091 grün · 4576046ce
- [ ] Ein Agent aus Projektdateien bleibt untätig, bis der Nutzer ihn auf diesem Rechner aktiviert; ein geänderter Baum fragt erneut (Z5). Der mitgelieferte Agent ist ab Werk aktiv.
  - Prüfung: critical · Test: geklonter Ordner mit Agent startet keinen Gedanken, Bestätigung des Nutzers · manual
- [x] Ohne Big-Brain antwortet der Agent mit der Ansicht und dem Angebot, ein Big-Brain zu verbinden; kein Modellaufruf.
  - Prüfung: standard · Fall unter `fixtures/agents/` und Komponententest · manual
  - Beleg: test · tests/unit/shared/agents/tick.test.ts mit fixtures/agents/, tests/unit/main/agents/runtime.test.ts, „antwortet mit der Ansicht und dem Angebot, ohne Modellaufruf“, und InboxShippedAgent.test.ts; CI-Lauf 51837270091 grün · 4576046ce
- [x] Mit Big-Brain startet eine Nachricht genau einen Gedanken in der Session des Chats mit `MINIMAP_AGENT_TOKEN`; eine zweite Nachricht während des Gedankens wird vorgemerkt, nicht zugestellt.
  - Prüfung: standard · Test mit Fake-Anbieter · manual
  - Beleg: test · tests/unit/main/agents/runtime.test.ts, „startet je Nachricht genau einen Gedanken in der Session des Chats, mit dem Token des Agenten“; CI-Lauf 51837270091 grün · 4576046ce
- [x] Journal des Agenten; Neustart der App spielt nach, ohne Gedanken oder Antworten zu wiederholen.
  - Prüfung: standard · Test mit Abbruch vor und nach dem Versand · manual
  - Beleg: test · tests/unit/main/agents/runtime.test.ts, „Journal und Neustart“; CI-Lauf 51837270091 grün · 4576046ce
- [ ] Agenten-Verwaltung zeigt den Agenten mit Status als Wort und „Warum?“ zum letzten Beschluss.
  - Prüfung: review · Live-Prüfung in der App · manual
- [ ] Texte nur aus dem i18n-Katalog; kein erklärender Hinweistext.
  - Prüfung: standard · Lint ohne Befund · manual

## Comments

**2026-12-24, Plan Zielarchitektur:** Dieses Ticket entstand vor den Entscheidungen E27, E34, E36, E89 und E102 des Plans [Zielarchitektur](../../architecture/specs/zielarchitektur.md) (Schritt 6, Teil 2). Vor dem Bau gilt: Die Kennung des mitgelieferten Agenten ist `assistant` (76), die Aktivierung baut 77, und seine Läufe hängt 78 an Harness und Session-Register. „Ab Werk aktiv“ im zweiten Kriterium bleibt für den mitgelieferten Agenten.

**2026-12-24, nach dem Spike (70):** Es gelten E152 und E154 des Plans. Der Baum wird je Takt von oben ausgewertet, ein Knoten findet die Quittung seiner Wirkung (kein Zeiger); eine fertige Antwort wird zugestellt, bevor ein neuer Gedanke startet; fällt das Big-Brain aus, antwortet der Agent aus einer Vorlage mit dem Grund; `fact` hat eine Verneinung und bindet seinen Gegenstand; der erste Schnitt hat sieben Knoten (`selector`, `sequence`, `fact`, `reply`, `read`, `think`, `wait`). Der Ordner des Agenten folgt E154 (`profile.md`, `tree.json`). Probe als Vorlage: [`tick.ts`](../research/spike-70/tick.ts). Dieses Ticket legt fest und beschreibt im Doc-Kommentar, was der Spike offen ließ und der erste Schnitt braucht: Die Laufzeit prüft die Aktivierung vor dem Takt (`tick` bleibt rein), `running` gilt je Session des Agenten (E41), und nach einer fehlgeschlagenen Zustellung bleibt die Nachricht unbeantwortet und der Status nennt den Grund ([Lücken 7, 14, 15](../research/spike-70/ergebnis.md)).

**2026-12-25, gebaut (Schreiber):**

- Festgelegt, was der Spike offen ließ: Die Laufzeit prüft die Aktivierung vor dem Takt (`src/main/agents/runtime.ts`), `running` gilt je Chat (`world.ts`), eine nicht zugestellte Antwort lässt die Nachricht unbeantwortet, hält die nächste nicht auf, und der Status nennt den Grund.
- Der Schlüssel einer Wirkung ist zugleich ihre `effectId` (`<Knoten>:<Nachricht>`). Eine Zeile des Journals ist ein ganzer Takt; eine zweite (`sent`) steht vor dem Versand. Begonnene Gedanken gelten nach einem Neustart als unterbrochen, nur beschlossene holt die Laufzeit nach.
- Der Name der Journaldatei hängt an einem Geheimnis des Rechners: Ein mit dem Projekt verteiltes Journal wird nie gelesen (Z5).
- Der Agent liest nur Nachrichten mit der Quittung dieses Rechners (`verified`), nicht jede Datei, die den Menschen als Absender nennt.
- „Big-Brain verbunden“ heißt: Claude ist im Standardkonto des Ordners angemeldet und in der Umgebung erlaubt. Der Plan legt das nicht fest; Frage an den Nutzer im Bericht.
- Nicht gebaut: der Ast „Mensch schreibt: warten“; die Inbox meldet kein Tippen.
- Offen bis agenten-zugriff/22: `view.show` über das Tor (`AgentOperations`, `operations` in `src/main/app/minimap-agents-parts.ts`). Bis dahin antwortet der Agent ohne Ansicht.
- Offen: Live-Prüfung in der App.

**2026-12-25, REL-4 und REL-7 behoben (Schreiber):**

- Unter der eigenen Nachricht steht der Stand des mitgelieferten Agenten mit den Wörtern der Zustellung („in Arbeit“ mit „Stoppen“, „wartet“, „gescheitert“ mit Grund, „abgebrochen“); ruht der Agent, „angehalten“ mit Grund. Quelle ist `AgentOverview.work`, aus ihr zählt auch „Offene Aufträge“ im Profil.
- „Stoppen“ (`minimap-agents.stop`) bricht nur den Gedanken zu dieser Nachricht ab. Der Agent antwortet dann „Kein Ergebnis: Abgebrochen.“, die nächste wartende Nachricht kommt an die Reihe, und sein Status nennt keinen Ausfall.
- Offen: Live-Prüfung in der App.

**2026-12-25, Nachtrag zum Stand (REL-2):** Er ersetzt die Punkte oben, die inzwischen überholt sind.

- agenten-zugriff/22 ist gemergt: Das Mini-Brain liest `view.show` über das Tor (`operationsAt` in `src/main/app/minimap-agents-parts.ts`), und der Agent antwortet mit der Ansicht. Nach E248 gilt das auch, wenn `mcpServerMinimap` aus ist; „Seite mitsenden“ schaltet die Ansicht ab.
- Die Frage zu „Big-Brain verbunden“ ist mit E247 entschieden, so wie gebaut: Claude ist im Standardkonto des Ordners angemeldet und in der Umgebung erlaubt. Eine Nachricht darf dann ohne weiteren Klick Kontingent verbrauchen.
- Teilen sich Hauptordner und Worktree einen Chat, handelt der Agent nach E250 in der Umgebung des Fensters, in dem der Mensch schreibt. Ist sie geschlossen, wartet die Nachricht.
- Kriterium 2 ist hier nur zur Hälfte belegbar: Ein Agent aus Projektdateien bleibt untätig, weil es noch keine Aktivierung gibt (`activation` liefert im Zusammenbau immer nichts). Dass der Nutzer ihn aktiviert und ein geänderter Baum erneut fragt, kommt mit [77](77-aktivierung-eines-agenten-auf-diesem-rechner.md).
- Bekannte Grenzen am Endstand: Gedanken sind nur je Chat begrenzt, nicht insgesamt (AGENT-13); ob eine Grenze je Agent gilt und welche, ist offen. Ein erreichtes Limit des Kontos fragt er nicht vorher ab, der Gedanke scheitert dann daran (AGENT-14). Ein vorgemerkter Gedanke aus einem geschlossenen Worktree-Fenster wartet, bis es wieder offen ist, und hält so lange auch die nächsten Nachrichten in seinem Chat auf; der Nutzer sieht den Grund und kann ihn stoppen (AGENT-N5, siehe Nachtrag unten). Ist der Ordner des Worktrees gelöscht, merkt der Agent das mit dem nächsten Ereignis oder der nächsten Übersicht, nicht von selbst im selben Moment. Behoben sind AGENT-7 (nach dem Schließen der Umgebung beginnt kein neuer Gedanke), AGENT-8 (die Liste der Sessions zeigt die des Agenten auch nach einem Neustart nicht) und AGENT-11 (ein Schreibfehler am Journal legt ihn nicht mehr still).
- Offen: Live-Prüfung in der App.

**2026-12-25, Nachtrag zu Ruhe und Ausfall (AGENT-N5, AGENT-28 bis AGENT-30, REL-5):**

- Vom Art-Director entschieden, nicht vom Nutzer: Was ruht, heißt überall „angehalten“ und nennt den Grund, auch eine Nachricht, die erst während der Pause kommt. Kann Claude Code hier nicht antworten, steht „Claude Code ist in diesem Projekt nicht verfügbar“ mit Grund da und, wenn eine Einstellung ihn aufhebt, deren Ort; einen Knopf gibt es nur, wenn eine Anmeldung hilft.
- Gründe fürs Ruhen (`AgentHalt`): Inbox pausiert (auch nach einem Notstopp), Agent pausiert, Chat pausiert, Fenster geschlossen, Journal der Zustellung nicht verfügbar, Ordner gerade gesperrt (`delivery-waiting`, AGENT-35), auch wenn die Sperre schon vor dem Öffnen des Fensters lag.
- Eine Nachricht aus einem geschlossenen Fenster wartet mit diesem Grund; der Agent nimmt keinen anderen Ordner (E250). „Stoppen“ bricht einen vorgemerkten Gedanken von dort ab, danach laufen die übrigen Nachrichten des Chats weiter. Ist der Ordner gelöscht, antwortet der Agent einmal „Kein Ergebnis: Ordner der Nachricht fehlt.“ und macht weiter.
- Bekannte Grenze (AGENT-29): „Anhalten“ und „Kette beenden“ im Gruppenchat gelten nur für Agenten, denen die Inbox zustellt, nicht für Minimap. Sie steuern eine Kette von Zustellungen; an Minimap stellt die Inbox nichts zu, und seine Laufzeit kennt die Kette nicht. Seinen Gedanken beendet „Stoppen“ unter der Nachricht; die Pause des Chats, die der Inbox und der Notstopp gelten auch für ihn.
- Bekannte Grenze (AGENT-32): Die Zeile der Chatliste zeigt den Stand von Minimap, die Suche `status:` darin kennt ihn nicht; sie findet nur, was die Inbox selbst zustellt. Vom Art-Director entschieden, nicht vom Nutzer: Das löst später eine Operation, kein neues Glied von `core`.
- 2026-12-26, Haken nach dem Schnitt M1 (`4576046ce`, Paket „frei“, CI-Lauf 51837270091 grün). Offen: Kriterium 2: die Aktivierung baut erst 77. Kriterium 6: Live-Prüfung fehlt. Kriterium 7: kein eigener Beleg, dass erklärender Text fehlt.
