# 08: Inbox, Canvas und Worktrees als Kern-Erweiterungen

**What to build:** Macht die Agent Inbox, Canvas und die Worktree-Verwaltung zu abschaltbaren Kern-Erweiterungen, einschließlich der Inhaltsarten der Felder, die sie beitragen. Die Inbox zieht hier um, nicht in 04: Der Spike ([02](02-spike-registries-aus-einer-liste.md)) fand sie zu verflochten, solange die Behälter aus [05](05-routen-und-zusammenbau-je-erweiterung.md) fehlen.

**Type:** task

**Blocked by:** 05, 07, 18

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Alle drei sind über die Liste registriert und in der Einstellungsseite abschaltbar; abgeschaltet erscheinen keine ihrer Seiten, Felder, Befehle oder Texte, und Board und Sessions laufen weiter.
- [ ] Inbox: Bereiche `inbox.*` und `inbox-access.*`, Seite (lazy, mit Filter), Befehle (auch `inbox-search`), Ribbon, Seitenleiste, Statusleiste, Suchquellen, Tray, Einstellungen und Texte kommen aus ihrem Eintrag; Kanäle, IDs und Einstellungsschlüssel bleiben; bestehende Unit- und E2E-Tests grün.
- [ ] Entfernen des Inbox-Eintrags (und ihrer eigenen Dateien) entfernt Bereich, Routen, Seite, Befehle, Einstellungen, Texte, Ribbon, Seitenleiste, Statusleiste, Suchquellen und Tray, ohne eine fremde Datei unter `src/` zu ändern; Autopilot, Sessions und Beenden laufen weiter und bauen die Inbox nicht mehr auf (Probe im Test oder dokumentierter Lauf; Kriterium aus 02, dort bei der Inbox nicht erfüllt).
- [ ] Inhaltsarten der Felder kommen aus `contributes.paneKinds` statt aus festen Schaltern; offene Felder einer abgeschalteten Erweiterung schließen mit einem Hinweis als Wort.
- [ ] Bestehende Tests grün; `npm run quality:change` ohne neuen Befund.

## Comments

2026-12-17 (Orchestrator): angepasst an Spike 02 und Entscheidung des Nutzers: Die Inbox wird hier Kern-Erweiterung statt in 04. Blocker 05 (Behälter) und 07 (Schalter) genügen; 04 ist über 05 vorausgesetzt.

Die Worktrees speisen das Board: der Fall testet `provides`/`uses` (Q22).

2026-12-17 (Orchestrator): Blockiert zusätzlich durch 18 (Ribbon, Seitenleiste, Dienst für den Kern). Anleitung aus 05 für den Umzug der Inbox:
- Haupt: `src/main/app/inbox-lifecycle.ts` wird `src/main/ipc/plugins/inbox.ts` mit `provides` (createAppInbox, createInboxBackground, `scope.own`), `contributes` (das heutige Objekt an `contributions.add('inbox', …)`), `routes` (routeInbox, routeInboxAccess, routeInboxArtifacts, routeInboxExchange, routeInboxJobs aus all.ts); `composeInbox` aus compose.ts, Inbox-Felder aus `RouteDependencies` entfernen; `InboxPorts` nach `parts.ports`, Adapter in `pluginPortsOn` (host-parts.ts). Quit-Texte `dialogs.quit.inboxQuit`/`inboxClosing` in den Beitrag, `showInboxAttention`, `knownInboxSessions`/`isInboxSession` allgemein benennen.
- Renderer: Span `inbox-paused` → `statusItems`; `<li>` in SettingsFolder.vue → `folderSettings`; `useInboxStore`/`useInboxDelivery` → `followers`; `chatSource`/`chatTextSource` → `searchSources` (Dateien search/sources/chats.ts, chat-text.ts ziehen mit); `inbox-search` → uiCommands der Inbox mit `overview`, Eintrag aus `corePlaces` streichen; `hasPageFilter` → `pages: { inbox: { filter: true } }`; `use-native-options` (`inboxProfile.efforts`) Texte in den Kern-Katalog; `inbox()`, `openInboxAction`, `openInboxChat` aus use-sidebar-actions in ein Composable der Inbox.
- Tests: Inbox-Antworten aus fake-api.ts nach tests/web/plugins/inbox.ts (`defaults`), aus sample-data.ts als `sample`.
