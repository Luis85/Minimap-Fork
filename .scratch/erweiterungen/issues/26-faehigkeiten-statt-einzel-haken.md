---
stage: backlog
---
# 26: Fähigkeiten statt Einzel-Haken

**What to build:** Der Kern erklärt *Fähigkeiten*: Dienste mit fester Schnittstelle, die er nutzt, wenn eine Erweiterung sie anbietet. Erweiterungen melden sich als Anbieter an. Dieses Ticket baut den Mechanismus und drei Fähigkeiten. Sie ersetzen Haken, die nach Maß einer Erweiterung gebaut sind: `agentDelivery`, `agentProfiles` und `worktreeView` mit der Regel „die erste gewinnt“. Die Hinweise an Tickets (`ticketHints`) bekommen statt der fest verdrahteten Prop `ticket.worktree` eine allgemeine Beschreibung des Tickets. Die vierte Fähigkeit `review-threads` (heute `reviewInbox`) baut [27](27-pruef-domaene-des-workflows-von-der-inbox-loesen.md). Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 4).

**Type:** task

**Blocked by:** 19

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q1, Q8, Q11, Q13, Q22), [Architektur](../specs/architektur.md) §3 und §5, Ticket [18](18-behaelter-fuer-ribbon-und-seitenleiste.md) (Entscheidung 2: „Der Kern nutzt einen Dienst einer Erweiterung nur über einen Beitrag“), `src/main/ipc/plugins/contributions.ts`, `src/renderer/src/plugins/define.ts`, `src/renderer/src/frame/plugin-slots.ts`.

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code, Haken für genau eine Erweiterung:
   - `agentDelivery` (`src/main/ipc/plugins/contributions.ts:48`, „die erste, die eine bietet“, Zeile 139-143) und `reviewInbox` (Zeile 50 und 145), beide nur für die Inbox.
   - `agentProfiles` (`src/renderer/src/plugins/define.ts:78`) und `worktreeView` (Zeile 99), beide „die erste gewinnt“ (`mergeSlots`, `src/renderer/src/frame/plugin-slots.ts:65` und `69`).
   - `ticketHints` (`define.ts:93`) bekommt `ticket` mit `{ worktree?: string }`. `TicketCopyPreview.vue` übergibt fest `{ worktree: shownWorktree }`, `TicketWorktreeHint.vue:9` liest genau das.
   - Agenten-Vorgaben außerhalb des Workflows: Der Dialog „Neue Session“ und das native Team lesen `DefaultAgent`/`defaultAgents` aus der Inbox (`src/shared/agent-inbox/profile-presets.ts:15-16`). Importiert wird das in `src/renderer/src/components/dialogs/NewAgentOptions.vue:3`, `components/sessions/DefaultAgentChoice.vue:2` und `composables/use-native-team.ts:11`. Das ist Auswahl von Agenten, keine Prüfung, gehört also zu `agent-directory` hier und nicht zu 27.
   Die übrigen Beiträge sind schon allgemein, weil sie sich addieren: `running`, `closing`, `keepsAlive`, `ownSessions`, `environmentOpened`, `tray`, `followers`, `searchSources`, `statusItems`, `dialogs`. Sie bleiben Beiträge.
2. Verhältnis zu Q22: `uses`/`provides` verbinden Erweiterungen untereinander; der Dienst heißt wie die Erweiterung, die ihn bietet (`src/shared/plugins/define.ts:139-144`). Eine Fähigkeit dagegen gehört dem Kern. Er legt Name, Schnittstelle und Regel fest, kennt aber keinen Anbieter. Es gibt so zwei Wege, nicht drei: Beiträge (viele, addiert) und Fähigkeiten (ein Anbieter oder viele, nach Regel der Fähigkeit). Die Umsetzung gibt die Erweiterung in ihrem Teil (`capabilities: { '<fähigkeit>': … }`).
   Wo nennt eine Erweiterung in ihren Daten, welche Fähigkeiten sie anbietet? **Entschieden (Nutzer, 2026-12-18):** (b) in einem eigenen Feld `capabilities: ['<fähigkeit>']`, in den Daten (`definePlugin`) wie im Manifest; `uses` und `provides` der Haupt-Teile bleiben, was Q22 sagt. Ein Feld mit zwei Bedeutungen je nach Seite verwirrt Autoren mehr als ein neues Feld. Verworfen: (a) Fähigkeiten in `provides`; das Manifest-Feld, das [23](23-aufraeumen-nach-dem-review.md) streicht, kommt nicht zurück.
3. Eine Fähigkeit hat eine Schnittstelle aus Ergebnissen statt Ausnahmen (`docs/architecture.md`). Ihre Daten haben Valibot-Schemas, damit ein Anbieter später auch im Erweiterungs-Host laufen kann (Q12).
4. Wie heißen die Fähigkeiten, und wie sind sie geschnitten? **Entschieden (Nutzer, 2026-12-18):** wie vorgeschlagen:
   - `message-delivery` (Haupt): eine Nachricht des Workflows an einen Menschen zustellen; heute `agentDelivery`.
   - `agent-directory` (Renderer): die Agenten, die ein Workflow als Schritt und „Neue Session“ als Vorgabe wählt; heute `agentProfiles` und `defaultAgents`.
   - `worktree-view` (Renderer): Kopf und Teil unter dem Raster in der Ansicht eines Worktrees; heute `worktreeView`.
   - `review-threads` (Haupt und Renderer) folgt in 27.
   `agent-directory` bleibt, weil die Profile selbst Kern sind (`src/shared/agent-profiles/`, Howto Zeile 43) und die Fähigkeit nur ihre Auswahl liefert. Getrennt bleiben `message-delivery` und `review-threads`, weil ein Anbieter für Zustellung (etwa Slack) keine Gespräche der Prüfung halten muss. Verworfen: `agent-profiles` statt `agent-directory`; `human-conversations` für Zustellung und Gespräche zusammen.
5. Was gilt bei mehreren Anbietern einer Fähigkeit mit einem Anbieter? **Entschieden (Nutzer, 2026-12-18):** (a) der erste in der Folge der Liste gilt; die anderen stehen in der Liste der Erweiterungen mit dem Wort „steht zurück“ (_English_: standing by) aus dem Katalog. Eine Wahl in den Einstellungen (b) kommt erst, wenn es einen zweiten echten Anbieter gibt. Verworfen: (c) der zweite startet nicht.
6. Bieten Nutzer-Erweiterungen Fähigkeiten schon in diesem Ticket an? **Entschieden (Nutzer, 2026-12-18):** (b) nur die Renderer-Fähigkeiten (`agent-directory`, `worktree-view`), weil Renderer-Teile ohnehin im Fenster laufen; die Haupt-Fähigkeiten über den Erweiterungs-Host baut [35](35-haupt-faehigkeiten-ueber-den-erweiterungs-host.md). Q8 verlangt den Weg für Nutzer; die Haupt-Fähigkeiten über den MessagePort brauchen Arbeit am Host, die dieses Ticket sprengt. Verworfen: (a) alle sofort, (c) nur Kern-Erweiterungen.
7. Die Hinweise an Tickets bekommen `ticket: TicketRef` aus dem Kern: Pfad der gezeigten Datei, Bereich, Nummer, Ort (`board`, `details`, `copy`). Die Worktrees leiten ihren Namen selbst aus dem Pfad und ihrem Store ab.
8. Abgrenzung im Glossar: *Fähigkeit* (des Kerns, von Erweiterungen angeboten) ist nicht `capability_profile`, die Rechte eines Agentenprofils (`GLOSSARY.md:277`). Im Code heißt der Ordner `capabilities`; der Glossar-Eintrag nennt den Unterschied.

## Abnahmekriterien

- [ ] `src/shared/capabilities/` erklärt `message-delivery`, `agent-directory` und `worktree-view`, je eine Datei mit Name, Seite (Haupt oder Renderer), Regel (ein Anbieter oder viele) und Schnittstelle. Schemas gibt es für alles, was eine Prozessgrenze kreuzt. Prüfweg: Unit-Test `tests/unit/shared/capabilities/catalog.test.ts`; Typtest mit `@ts-expect-error`, dass eine Funktion einer Fähigkeit ohne Ergebnis mit `reason` (`{ reason }` aus geschlossener Menge) nicht übersetzt.
- [ ] `MainContributions` hat kein `agentDelivery` mehr; `RendererPlugin` und `PluginSlots` haben kein `agentProfiles` und kein `worktreeView` mehr. Der Kern fragt `capabilities.get('<fähigkeit>')`. `reviewInbox` bleibt bis 27. Prüfweg: Grep nach `agentDelivery`, `agentProfiles` und `worktreeView` in `src/main/ipc/plugins/contributions.ts`, `src/renderer/src/plugins/define.ts` und `src/renderer/src/frame/plugin-slots.ts` ohne Treffer.
- [ ] Kein Modul außerhalb der Inbox importiert `profile-presets` aus `agent-inbox`; Dialog „Neue Session“ und natives Team lesen Vorgaben über `agent-directory`. Prüfweg: Grep nach `agent-inbox/profile-presets` in `src/renderer/src/components/dialogs/`, `components/sessions/` und `composables/use-native-team.ts` ohne Treffer.
- [ ] Inbox und Worktrees bieten ihre Fähigkeiten mit dem Feld `capabilities` (Entscheidung 2) in den Daten und der Umsetzung im Teil an. Die App verhält sich wie vorher: Zustellung, Agenten der Workflows und von „Neue Session“, Ansicht eines Worktrees. Prüfweg: `tests/unit/main/app/workflow-actors.test.ts`, `tests/unit/main/ipc/plugins/probe.test.ts` und `tests/unit/renderer/src/plugins/slots.node.test.ts` grün, ohne geänderte `expect`-Zeile (`git diff -G expect` auf diese Dateien leer); `npm run test:e2e:kern` grün.
- [ ] Ohne Anbieter verhält sich der Kern wie heute ohne Inbox bzw. ohne Worktrees; ein abgeschalteter Anbieter fällt ohne Neustart heraus (Q11). Prüfweg: Unit-Test je Fähigkeit mit und ohne Anbieter mit einer Probe-Erweiterung.
- [ ] Zwei Anbieter einer Fähigkeit mit einem Anbieter folgen Entscheidung 5; der zurückstehende zeigt sein Wort in der Liste der Erweiterungen. Prüfweg: Unit-Test im Projekt `renderer-node`; Text im Katalog de und en (Lint `feste-texte`).
- [ ] Das Manifest nimmt `capabilities` an. Ein Name außerhalb des Katalogs und, bis [35](35-haupt-faehigkeiten-ueber-den-erweiterungs-host.md), eine Haupt-Fähigkeit liefern `invalid-manifest` mit Pfad `capabilities`; `validate_manifest` meldet denselben Pfad. Prüfweg: Unit-Test in `tests/unit/shared/extension-api/manifest.test.ts`.
- [ ] Eine Nutzer-Erweiterung bietet `agent-directory` oder `worktree-view` an (Entscheidung 6), und der Kern nutzt sie wie die einer Kern-Erweiterung. Prüfweg: Unit-Test mit einer Probe aus `fixtures/erweiterungen/` über `manifestToPlugin` ([25](25-ein-beschreiber-fuer-kern-und-nutzer.md)).
- [ ] Hinweise an Tickets bekommen `TicketRef` aus dem Kern, und `TicketWorktreeHint.vue` liest seinen Worktree selbst. Prüfweg: Grep nach `:ticket="{ worktree` in `src/renderer/src/` ohne Treffer; Komponenten-Test des Hinweises.
- [ ] `GLOSSARY.md` hat den Eintrag **Fähigkeit** (_English_: capability) mit der Abgrenzung zu *Beitrag*, *Dienst* (`uses`) und `capability_profile` (Entscheidung 8). `docs/howto/neue-kern-erweiterung.md`, Architektur §3/§5 und `docs/breaking-changes.md` nennen die Fähigkeiten. Prüfweg: Grep nach „Fähigkeit“ in den vier Dateien und nach `capability_profile` im neuen Glossar-Eintrag.

## Comments
