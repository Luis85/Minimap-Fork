---
stage: backlog
---
# 26: Fähigkeiten statt Einzel-Haken

**What to build:** Der Kern erklärt *Fähigkeiten*: Dienste mit fester Schnittstelle, die er nutzt, wenn eine Erweiterung sie anbietet. Erweiterungen melden sich als Anbieter an. Das ersetzt Haken, die nach Maß einer Erweiterung gebaut sind: `agentDelivery`, `reviewInbox`, `agentProfiles` und `worktreeView` mit der Regel „die erste gewinnt“. Die Hinweise an Tickets (`ticketHints`) bekommen statt der fest verdrahteten Prop `ticket.worktree` eine allgemeine Beschreibung des Tickets. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 4).

**Type:** task

**Blocked by:** 19

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q1, Q8, Q11, Q13, Q22), [Architektur](../specs/architektur.md) §3 und §5, Ticket [18](18-behaelter-fuer-ribbon-und-seitenleiste.md) (Entscheidung 2: „Der Kern nutzt einen Dienst einer Erweiterung nur über einen Beitrag“), `src/main/ipc/plugins/contributions.ts`, `src/renderer/src/plugins/define.ts`, `src/renderer/src/frame/plugin-slots.ts`.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code, Haken für genau eine Erweiterung:
   - `agentDelivery` (`src/main/ipc/plugins/contributions.ts:48`, „die erste, die eine bietet“, Zeile 139-143) und `reviewInbox` (Zeile 50 und 145), beide nur für die Inbox. `ReviewInbox` ist aus Typen des Workflows gebaut, die Typen der Inbox enthalten (Zeile 17 und 57).
   - `agentProfiles` (`src/renderer/src/plugins/define.ts:78`) und `worktreeView` (Zeile 99), beide „die erste gewinnt“ (`mergeSlots`, `src/renderer/src/frame/plugin-slots.ts:65` und `69`).
   - `ticketHints` (`define.ts:93`) bekommt `ticket` mit `{ worktree?: string }`. `TicketCopyPreview.vue` übergibt fest `{ worktree: shownWorktree }`, `TicketWorktreeHint.vue:9` liest genau das.
   Die übrigen Beiträge sind schon allgemein, weil sie sich addieren: `running`, `closing`, `keepsAlive`, `ownSessions`, `environmentOpened`, `tray`, `followers`, `searchSources`, `statusItems`, `dialogs`. Sie bleiben Beiträge.
2. Verhältnis zu Q22: `uses`/`provides` verbinden Erweiterungen untereinander; der Dienst heißt wie die Erweiterung, die ihn bietet (`src/shared/plugins/define.ts:139-144`). Eine Fähigkeit dagegen gehört dem Kern. Er legt Name, Schnittstelle und Regel fest, kennt aber keinen Anbieter. Es gibt so zwei Wege, nicht drei: Beiträge (viele, addiert) und Fähigkeiten (ein Anbieter oder viele, nach Regel der Fähigkeit). Die Umsetzung gibt die Erweiterung in ihrem Teil (`capabilities: { '<fähigkeit>': … }`).
   Frage: Wo nennt eine Erweiterung in ihren Daten, welche Fähigkeiten sie anbietet?
   - (a) in `provides`: Das Feld im Manifest bekommt so seine Bedeutung (siehe [23](23-aufraeumen-nach-dem-review.md), Entscheidung 3). Dann nennt `uses` Erweiterungen, `provides` aber Fähigkeiten, und Q22 braucht einen neuen Wortlaut.
   - (b) in einem eigenen Feld `capabilities: ['<fähigkeit>']`; `provides` fällt weg (23, Option a), und `uses`/`provides` bleiben, was Q22 sagt.
   Empfehlung: (b). Ein Feld mit zwei Bedeutungen je nach Seite verwirrt Autoren mehr als ein neues Feld. Wählt der Nutzer (b), gilt in 23 Option (a) statt (b).
3. Eine Fähigkeit hat eine Schnittstelle aus Ergebnissen statt Ausnahmen (`docs/architecture.md`). Ihre Daten haben Valibot-Schemas, damit ein Anbieter später auch im Erweiterungs-Host laufen kann (Q12).
4. Frage: Wie heißen die Fähigkeiten, und wie sind sie geschnitten? Vorschlag:
   - `message-delivery` (Haupt): eine Nachricht des Workflows an einen Menschen zustellen; heute `agentDelivery`.
   - `review-threads` (Haupt und Renderer): Gespräche der Prüfung eines Tickets lesen und schreiben; heute `reviewInbox`. Die Schnittstelle legt [27](27-pruef-domaene-des-workflows-von-der-inbox-loesen.md) fest.
   - `agent-directory` (Renderer): die Agenten, die ein Workflow als Schritt wählt; heute `agentProfiles`.
   - `worktree-view` (Renderer): Kopf und Teil unter dem Raster in der Ansicht eines Worktrees; heute `worktreeView`.
   Alternativen: `agent-profiles` statt `agent-directory`, weil das Glossar *Agentenprofil* kennt; `review-threads` und `message-delivery` zusammen als `human-conversations`, weil heute beide die Inbox anbietet.
   Empfehlung: die vier Namen wie vorgeschlagen. `agent-directory` bleibt, weil die Profile selbst Kern sind (`src/shared/agent-profiles/`, Howto Zeile 43) und die Fähigkeit nur ihre Auswahl liefert. Getrennt bleiben `message-delivery` und `review-threads`, weil ein Anbieter für Zustellung (etwa Slack) keine Gespräche der Prüfung halten muss.
5. Frage: Was gilt bei mehreren Anbietern einer Fähigkeit mit einem Anbieter?
   - (a) der erste in der Folge der Liste, die anderen stehen mit Wort in der Liste der Erweiterungen;
   - (b) der Nutzer wählt in den Einstellungen;
   - (c) der zweite startet nicht, mit Grund aus der geschlossenen Menge.
   Empfehlung: (a) für jetzt, mit dem Wort „steht zurück“ (_English_: standing by) aus dem Katalog; (b) erst, wenn es einen zweiten echten Anbieter gibt.
6. Frage: Bieten Nutzer-Erweiterungen Fähigkeiten schon in diesem Ticket an?
   - (a) ja, alle vier;
   - (b) nur die Renderer-Fähigkeiten (`agent-directory`, `worktree-view`), weil Renderer-Teile ohnehin im Fenster laufen; die Haupt-Fähigkeiten folgen mit einem eigenen Ticket über den Erweiterungs-Host;
   - (c) nein, nur Kern-Erweiterungen.
   Empfehlung: (b). Q8 verlangt den Weg für Nutzer; die Haupt-Fähigkeiten über den MessagePort brauchen Arbeit am Host, die dieses Ticket sprengt.
7. Die Hinweise an Tickets bekommen `ticket: TicketRef` aus dem Kern: Pfad der gezeigten Datei, Bereich, Nummer, Ort (`board`, `details`, `copy`). Die Worktrees leiten ihren Namen selbst aus dem Pfad und ihrem Store ab.

## Abnahmekriterien

- [ ] `src/shared/capabilities/` erklärt die Fähigkeiten aus Entscheidung 4, je eine Datei mit Name, Seite (Haupt oder Renderer), Regel (ein Anbieter oder viele) und Schnittstelle. Schemas gibt es für alles, was eine Prozessgrenze kreuzt. Prüfweg: Unit-Test `tests/unit/shared/capabilities/catalog.test.ts`; Lint-Test, dass jede Fähigkeit Ergebnisse mit `reason` liefert und keine Ausnahme.
- [ ] `MainContributions` hat kein `agentDelivery` und kein `reviewInbox` mehr; `RendererPlugin` hat kein `agentProfiles` und kein `worktreeView` mehr. Der Kern fragt `capabilities.get('<fähigkeit>')`. Prüfweg: Grep nach `agentDelivery`, `reviewInbox`, `agentProfiles` und `worktreeView` in `src/main/ipc/plugins/contributions.ts`, `src/renderer/src/plugins/define.ts` und `src/renderer/src/frame/plugin-slots.ts` ohne Treffer.
- [ ] Inbox und Worktrees bieten ihre Fähigkeiten mit dem Feld aus Entscheidung 2 in den Daten und der Umsetzung im Teil an. Die App verhält sich wie vorher: Zustellung, Prüfung, Agenten der Workflows, Ansicht eines Worktrees. Prüfweg: die bestehenden Tests ohne geänderte Erwartung grün (`tests/unit/main/app/workflow-actors.test.ts`, `tests/unit/main/ipc/plugins/probe.test.ts`, `tests/unit/renderer/src/plugins/slots.node.test.ts`); `npm run test:e2e:kern` grün.
- [ ] Ohne Anbieter verhält sich der Kern wie heute ohne Inbox bzw. ohne Worktrees; ein abgeschalteter Anbieter fällt ohne Neustart heraus (Q11). Prüfweg: Unit-Test je Fähigkeit mit und ohne Anbieter mit einer Probe-Erweiterung.
- [ ] Zwei Anbieter einer Fähigkeit mit einem Anbieter folgen Entscheidung 5; der zurückstehende zeigt sein Wort in der Liste der Erweiterungen. Prüfweg: Unit-Test im Projekt `renderer-node`; Text im Katalog de und en (Lint `feste-texte`).
- [ ] Eine Nutzer-Erweiterung bietet eine Fähigkeit nach Entscheidung 6 an. Prüfweg: Unit-Test mit einer Probe aus `fixtures/erweiterungen/` über `manifestToPlugin` ([25](25-ein-beschreiber-fuer-kern-und-nutzer.md)).
- [ ] Hinweise an Tickets bekommen `TicketRef` aus dem Kern. Keine Stelle des Rahmens übergibt `worktree`, und `TicketWorktreeHint.vue` liest seinen Worktree selbst. Prüfweg: Grep nach `worktree:` in `src/renderer/src/components/preview/TicketCopyPreview.vue` an der Stelle der Hinweise ohne Treffer; Komponenten-Test des Hinweises.
- [ ] `GLOSSARY.md` hat den Eintrag **Fähigkeit** (_English_: capability) mit der Abgrenzung zu *Beitrag* und *Dienst* (`uses`). `docs/howto/neue-kern-erweiterung.md`, Architektur §3/§5 und `docs/breaking-changes.md` nennen die Fähigkeiten. Prüfweg: Grep nach „Fähigkeit“ in den vier Dateien.

## Comments
