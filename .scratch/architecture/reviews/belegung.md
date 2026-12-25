# Belegung der Befunde

Stand: 25. Dezember 2026, 12:30 UTC, `pr-369/stand` auf `cb70ecfb9`, `pr-357/stand` auf `a32b6cfaa`. Diese Datei schreibt nur die Review-Sitzung.

- Jeder Befund hat genau eine zuständige Sitzung. Sie steht hier, sobald der Befund verschickt ist; niemand sonst baut daran.
- Gebündelt wird nach Dateien: Wer eine Datei hat, bekommt auch die weiteren Befunde darin.
- Lassen Plan und Ticket mehrere Wege zu, entscheidet die Umbau-Sitzung (beim Rahmen die Rahmen-Sitzung) oder der Nutzer, bevor der Befund verteilt wird. Die Entscheidung steht im Befund.
- Zustand: `offen`, `in Arbeit`, `geliefert` (Branch fertig, nicht gemergt), `gemergt` (noch nicht nachgeprüft), `erledigt` (nachgeprüft). Den Branch meldet die zuständige Sitzung; steht keiner da, ist er mir nicht bekannt.

**Rollen seit 25. Dezember 2026, 13:03 UTC** (vom Nutzer gewünscht): „Umbau“ in den Tabellen meint für offene Arbeit die Sitzung „Bau Umbau“ (`session_012v81oXW2WqCSNvmYufhLda`). Alles, was gemergt wird, geht über den Merge-Koordinator (`session_012v81oZtAb8MVdqTe6VqRXa`), an ihn gehen auch die Urteile. Die frühere Umbau-Sitzung ist Art-Director und baut nicht mehr.

## Offen: halten den Umbau (P0 und P1)

| Befund | Dateien | Sitzung | Branch | Stand |
| --- | --- | --- | --- | --- |
| AGENT-1 (P0) | `src/main/agents/journal.ts`, `src/shared/agents/world.ts` | Improvement | `pr-369/befunde-agent-journal` | nachgeprüft auf `0fea2ea01`, gemergt `2d25f322d` |
| AGENT-20 bis 23 (P2) | siehe `agent-im-composer.md` | Improvement | nicht gemeldet | offen |
| AGENT-2 | `src/main/agents/runtime.ts`, `src/main/ipc/plugins/inbox/agent-chats.ts`, `src/main/agent-inbox/delivery-controls.ts` | Improvement | `pr-369/befunde-agent-fenster`, mit AGENT-6, AGENT-N1 und REL-1 | nachgeprüft auf `a8a26082f`, gemergt `2d25f322d` |
| AGENT-3 | `src/main/agents/runtime.ts`, `src/main/ipc/plugins/inbox/agent-chats.ts`, `src/main/agent-inbox/delivery-controls.ts` | Improvement | `pr-369/befunde-agent-pause` | im Kern weg auf `9fe5d7126`, **Merge erst mit AGENT-24 und 25** |
| **AGENT-24, 25 (P1)** | `delivery-service.ts`, `agent-chats.ts`, siehe `agent-im-composer.md` | Improvement | `pr-369/befunde-agent-pause` | offen |
| AGENT-26 bis 30 (P2) | siehe `agent-im-composer.md` | Improvement | nicht gemeldet | offen; AGENT-30: Art-Director hat aus Ticket 71 abgeleitet, den Grund zu nennen, im Bau |
| Kit-Leser 1, 2, KIT-2 | `src/shared/pull-request-record.ts`, `src/shared/agent-profiles/read.ts`, `src/shared/environment-file/read.ts` | Improvement | `pr-369/befunde-kit-akte` | **Rest offen: KIT-13 (P1)**, Merge erst damit |
| KIT-14 (P1, auch auf `main`), KIT-15 (P2) | `src/shared/workflow/import/source.ts`, `src/main/studio/design-system-text.ts` | Improvement | nicht gemeldet | offen |
| Kit-Leser 3 | `src/shared/workflows/file.ts`, `src/shared/workflows/bpmn/xml.ts` | Improvement | `pr-369/befunde-kit-xml` | **weg**, gemergt `def528295` |
| KIT-8 bis 10 (P2) | siehe `projekt-kit-erster-stand-nachpruefung.md` | Improvement | `pr-369/befunde-kit-rest` | nachgeprüft auf `283eea90b`, Merge mit KIT-13 |
| KIT-1 | `src/shared/pull-request-record.ts`, `scripts/project-kit/pull-requests.ts` | Improvement | `pr-369/befunde-kit-akte` | nachgeprüft auf `f3f547150`, Merge mit KIT-13 |
| REL-3 (P0) | `src/shared/agent-provider.ts`, `src/main/agents/thought.ts` (Eingabe des Turns), `src/main/adapters/studio-tool/host.ts` | Umbau | `pr-369/rel-3` | erledigt, gemergt `56e81c72e`, nachgeprüft |
| REL-4 | `InboxConversation.vue`, `InboxComposer.vue` | Umbau | `pr-369/rel-4` | erledigt, gemergt `94a3b0b9e`, nachgeprüft |
| AGENT-6 (P1 wegen E250) | siehe `agent-im-composer.md` | Improvement | `pr-369/befunde-agent-fenster` | nachgeprüft auf `a8a26082f`, gemergt `2d25f322d` |
| REL-9 und REL-53, REL-10 (auch REL-24, 45, 54), REL-48 | Abgleich mit `main`, Typenpaket, Fassung 1.3 | Umbau | Abgleich mit `main` | #333 und #378 erledigt, `a3f19d531` nachgeprüft (`abgleich-main-333.md`); #351 nachgeprüft (`abgleich-main-351.md`), gemergt `84c76d0be` |
| REL-26, REL-46 | Belege aus der CI: Lauf mit `::1`, Lauf `kern` samt Dauer | Umbau | Prüfstand #2 | erledigt: Lauf 51788858817 auf `f093c737e`; `loopback.platform.test.ts` 7 von 7, keiner übersprungen (die drei Fälle mit `::1` überspringen sich ohne IPv6 sichtbar); `kern` bereit nach 638 ms, Lauf 5666 ms |
| REL-14 | `specs/baubericht.md` | Merge-Koordinator | `pr-369/stand` | **weg**, nachgesehen auf `16ecd6b19` |
| TUEREN-1 (Rest von REL-29), dazu TUEREN-2 (P2) | `RemoteControl.vue`, `src/main/remote-control/shares.ts`, `identity.ts` | Rahmen | `pr-369/paket-rel-tueren` | nachgeprüft auf `10bc73259`, gemergt `0f41309c5` |
| AZ31-1, 2 (P1), 3 bis 10 (P2) | ADR 0059, `docs/architecture.md`, Glossar, siehe `adr-kern-ohne-fenster.md` | Bau Umbau | `pr-369/agenten-zugriff-31` | 1 bis 9 erledigt: `a8a555d4e` gemergt, AZ31-6 mit `960edace9` nachgeprüft, darf gemergt werden; AZ31-10 nachgeprüft auf `654e9eefd`, darf gemergt werden |
| STATIK-N1 (P0) | `.claude/skills/claim-pr/pr-record.mjs`, siehe `statik-und-factory.md` | Bau Umbau | `pr-369/geteilte-domaene-12` | **weg**, gemergt `86ed90958` |
| STATIK-N2, N3 (P2) | `tests/unit/scripts/skill-skripte.test.ts` | Bau Umbau | `pr-369/geteilte-domaene-12` | nachgeprüft auf `6ec3d18d8`, gemergt `1d84e3ee5` |
| FACTORY-1 bis 20 | siehe `statik-und-factory.md` | Art-Director | `pr-369/leitstand` | weg auf `f891f12fa`, 11 nur halb |
| FACTORY-21 bis 24 (P1), 25 bis 32 (P2) | siehe `statik-und-factory.md` | Art-Director | `pr-369/leitstand` | offen, P1 halten den Leitstand und den Umbau |
| QUALITAET-2 (P1) | siehe `lokale-pruefungen-umbau.md` | Improvement | nicht gemeldet | offen, hält den Schnitt M1 des Umbaus |
| STATUS-1 (P1) | siehe `core-status.md` | Bau Umbau | `pr-369/agenten-zugriff-34` | weg, nachgeprüft auf `99172a3e2`, Merge nach M1 |
| STATUS-2, 3 weg; STATUS-4 (P1, hält Schnitt M2) | siehe `core-status.md` | Bau Umbau | `pr-369/agenten-zugriff-34` `8bde9de70`, STATUS-4 in 33 | 34 darf nach `stand-m2`; STATUS-4 offen |
| ANTWORT-1 (P1), 2 (P2) | siehe `entscheidungen-nutzer-1435.md` | Rahmen | `pr-369/befunde-tickets-265` | ANTWORT-1 weg auf `ed515c50c`, darf gemergt werden; ANTWORT-2 offen |
| ANTWORT-3 (P2) | agenten-zugriff/35, siehe `entscheidungen-nutzer-1435.md` | Art-Director | nicht gemeldet | offen, vor dem Bau von 35 |
| STATIK-1, Rest | `src/shared/agents/thought.ts`, `src/shared/agents/world.ts`, Exporte der Agenten-Dateien, `parseRecord` | Umbau (von Improvement übernommen) | `pr-369/befunde-agent-pause`, eigener Commit; `collect` erst nach REL-3 | erledigt, gemergt `e1c750d84`, `f093c737e`; neu ist STATIK-N1 |

## Offen: halten den App-Rahmen (P1)

| Befund | Dateien | Sitzung | Branch | Stand |
| --- | --- | --- | --- | --- |
| TICKET-1, TICKET-2 | Ticket 07; Session-Baum, `use-session-tree-drag.ts` | Rahmen | Vorhaben #357 | TICKET-1 weg, nachgeprüft auf `68c54c1da`; TICKET-2 mit dem CI-Lauf auf `cda558bca` |
| TICKET-3, TICKET-4 | `scripts/quality/app-frame/`, `scripts/lib/app-frame.mjs`, `rahmen-liste.test.ts`, `importeure-der-rahmen-stores.test.ts` | Rahmen | Vorhaben #357 | beide weg; TICKET-4 nachgeprüft auf `771c7c65b`, gemergt `9ee022b79` |
| TICKET-5 bis 7 (P2) | `scripts/lib/app-frame.mjs`, siehe `ticket-urteile-rahmen-m1.md` | Rahmen | mit TICKET-4 | nachgeprüft auf `771c7c65b`, gemergt `9ee022b79` |
| QUALITAET-1 | `scripts/quality/quality.mjs`, `scripts/lib/app-frame.mjs` | Rahmen | `pr-357/befunde-messung` | nachgeprüft auf `6b9e96ab1`, gemergt `9ee022b79` |

## Offen: halten nichts auf (P2)

| Befund | Dateien | Sitzung | Branch | Stand |
| --- | --- | --- | --- | --- |
| AGENT-N1 | siehe `agent-im-composer.md` | Improvement | `pr-369/befunde-agent-fenster` | nachgeprüft auf `a8a26082f`, gemergt `2d25f322d` |
| AGENT-N2 bis N7 | siehe `agent-im-composer.md` | Improvement | nicht gemeldet | offen; N6 mit AGENT-7, N7 als Kriterium in Ticket 75 |
| AGENT-7 bis AGENT-15 | siehe `agent-im-composer.md` | Improvement | `pr-369/befunde-*` | offen; AGENT-10 im Bau |
| AGENT-16 bis 19 (P2) | siehe `agent-im-composer.md` | Improvement | `pr-369/befunde-agent-oberflaeche` | weg auf `d1272614b`, Merge erst mit AGENT-24 und 25 |
| AGENT-31 (mit AGENT-N2), AGENT-32 (P2) | siehe `agent-im-composer.md` | Improvement | nicht gemeldet | offen |
| ABGLEICH-1 (P2, E259) | siehe `abgleich-main-333.md` | Bau Umbau | `pr-369/workflows-78` | nachgeprüft auf `79a04c6f1`, gemergt `0566cb374` |
| ABGLEICH-2 bis 5 (P2) | siehe `doku-buendel-und-einordnung-79.md` | Bau Umbau | `pr-369/agenten-zugriff-31` | nachgeprüft auf `654e9eefd`, darf gemergt werden |
| ABGLEICH-7 bis 9 (P2) | siehe `doku-buendel-und-einordnung-79.md` | Bau Umbau | `pr-369/agenten-zugriff-31` | nachgeprüft auf `654e9eefd`, darf gemergt werden |
| ABGLEICH-6 (P2) | siehe `stroeme.md` | Bau Umbau | `pr-369/agenten-zugriff-38` | weg auf `e12eb6acc`, Merge mit dem Ticket nach M1 |
| STROM-1 bis 5 | siehe `stroeme.md` | Bau Umbau | `pr-369/agenten-zugriff-38` `efdd9631b` | weg, darf nach `stand-m2` |
| MERKMAL-1 (P1, M2), 2 (P2) | siehe `katalog-merkmale.md` | Bau Umbau | `pr-369/agenten-zugriff-40` | weg, `32f5f53b8` |
| TICKETS96-1, 2 (P2) | siehe `tickets-96-97-und-haken-m1.md` | Rahmen, Art-Director | im Stand | weg |
| TICKETS96-3 (P2) | erweiterungen/96 | Rahmen | `pr-369/befunde-96` `e72ce4839` | weg, darf gemergt werden |
| KATALOG-1 (P1), 2, 3 (P2) | agenten-zugriff/39, siehe `katalog-befragen.md` | Umbau | nicht gemeldet | offen, KATALOG-1 hält 39 |
| Planprüfung Rahmen: F1 mit P-5 (P0), P1 in 16 Themen | siehe `planpruefung-app-rahmen/README.md` | Art-Director | Plan auf `cb93f93a1` | offen |
| DOKU-1 bis 3 (P2) | siehe `doku-buendel-und-einordnung-79.md` | Bau Umbau | `pr-369/git-21` | nachgeprüft auf `8dcc0b6a3`, darf gemergt werden |
| DOKU-4 (P2) | agenten-zugriff/43 | Bau Umbau | `pr-369/git-21` | nachgeprüft auf `8dcc0b6a3`, darf gemergt werden |
| TICKET-12 (P2) | siehe `ticket-urteile-rahmen-m1.md` | Rahmen | `pr-357/befunde-rel-78` | nachgeprüft auf `94be3a928`, darf nach M1 mit #351 gemergt werden |
| ABGLEICH79-1, 2 (P1) | siehe `abgleich-main-79.md`; Vermerke im Baubericht, in erweiterungen/57 und app-rahmen/132 | Merge-Koordinator | `pr-369/main-79` | weg, `609a6ad67` |
| PLAN79-1 bis 5 (P1), 6 (P2) | siehe `abgleich-main-79.md`, letzter Abschnitt | Art-Director | nicht gemeldet | offen, je vor dem Bau des Tickets |
| ABGLEICH79-3 (P2) | siehe `abgleich-main-79.md` | Art-Director | nicht gemeldet | halb weg, `d-profildateien.md` fehlt |
| vier P2 zum Abgleich mit #351 (Probe „Entfernen“, Aufzeichnung, `ecs.*`, Halt ohne Lauf), ABGLEICH-10 | siehe `abgleich-main-351.md` | Rahmen (Schreiber) | `pr-369/befunde-main-351`, `-nachtrag` | nachgeprüft auf `eb7704278` und `4cefb6702`, darf gemergt werden |
| CALM-1 (P1, steckt in `main`) | siehe `rahmen-main-351.md` | Rahmen | `pr-369/paket-calm-1` `3cb62b8ef` | weg, darf gemergt werden |
| SERVE-1, 2, 5, 6 weg; SERVE-7 (P2) | siehe `minimap-serve.md` | Bau Umbau | `pr-369/agenten-zugriff-32` `cdc3d1a89` | darf nach `stand-m2`; Windows-Beleg zu SERVE-2 offen |
| SERVE-3, 4 | siehe `minimap-serve.md` | Bau Umbau | Ticket 33 | offen |
| Kit-Leser 4 und 5 | `tests/unit/scripts/pr-record-app.test.ts` | Improvement | `pr-369/befunde-kit-akte` | nachgeprüft auf `f3f547150`, Merge mit KIT-13 |
| KIT-5 bis KIT-7 | `scripts/project-kit/run.ts`, `pull-requests.ts`, `commands/status.ts`, `commands/workflows.ts` | Improvement | `pr-369/befunde-kit-akte` | nachgeprüft auf `f3f547150`, Merge mit KIT-13 |
| ECS-5 | `src/shared/studio/ecs-objects.ts`, `src/shared/studio/product-definitions.ts` | Improvement | `pr-369/befunde-ecs-laufzeit` | erledigt, gemergt `0237ea555` |
| ECS-N3 | `tests/unit/shared/studio/product-definitions.load.test.ts` | Improvement | `pr-369/befunde-ecs-rest` | nachgeprüft auf `1da6c7132`, darf gemergt werden |
| ECS-N1, ECS-N2 (Rest von ECS-7) | `docs/howto/ecs-cli-mcp.md`, `docs/breaking-changes.md`, Ticket studio-ecs/35 und ein Folgeticket | Improvement | `pr-369/befunde-ecs-hilfe` (mit REL-50, 51) | nachgeprüft auf `9f51945bf` mit REL-50, 51, erledigt, gemergt `35d27a999` |
| ECS-N4 bis N6 | siehe `ecs-ueber-katalog.md` | Improvement | `pr-369/befunde-ecs-rest` | nachgeprüft auf `1da6c7132`, darf gemergt werden |
| SPUR-N1 | `src/shared/workflow/plan-gaps.ts` | Umbau | nicht gemeldet | erledigt, gemergt `e1c82e0bf` |
| SPUR-N2 (P2) | `src/shared/workflow/plan-gaps.ts`, siehe `projekt-kit-spur.md` | Bau Umbau | `pr-369/geteilte-domaene-16` | nachgeprüft auf `9f703a751`, gemergt `12514c962` |
| KOPPLUNG-N3 | `src/main/adapters/remote-control/pairing-log.ts`, `src/main/diagnostics/logger.ts` | Improvement | `pr-369/befunde-kopplung-absender` | erledigt, gemergt `c2d738441` |
| REL-2, 5, 8, 11, 12 | `src/main/app/minimap-agents-parts.ts`, `src/main/agents/`, `src/shared/agents/`, `InboxAgentDetail.vue`, `src/shared/agent-profiles/shipped-agent.ts`, Ticket 71 | Improvement | nach AGENT-1 bis 3 | offen |
| REL-16, 18 bis 23 | `scripts/project-kit/`, `docs/breaking-changes.md` | Improvement | nach `befunde-kit-akte` | `pr-369/befunde-kit-ausgabe` `67f1d772b` nachgeprüft, Merge mit kit-akte |
| KIT-11, 12 (P2) | siehe `projekt-kit-erster-stand-nachpruefung.md` | Improvement | `pr-369/befunde-kit-rest` | nachgeprüft auf `283eea90b`, Merge mit KIT-13 |
| KIT-16, 17 (P2) | siehe `projekt-kit-erster-stand-nachpruefung.md` | Improvement | nicht gemeldet | offen |
| REL-49, 52, ECS-N7 weg; ECS-N8, KIT-18 (P2) | siehe `ecs-werkzeugname-351.md` | Improvement | `pr-369/befunde-ecs-351` `4b52f551c` | darf gemergt werden; ECS-N8, KIT-18 offen |
| REL-7 | `SidebarInboxList.vue`, `InboxDeliveryDialog.vue`, `InboxJobs.vue` | Umbau | mit REL-4 | erledigt, gemergt `94a3b0b9e`, nachgeprüft |
| REL-27, 28, 30 bis 33 | wie TUEREN-1, `RemoteDevices.vue`, `McpEndpoint.vue` | Rahmen | `pr-369/paket-rel-tueren` | erledigt, gemergt `4a0d83b60` vor TUEREN-1 |
| REL-36, 39 bis 43 | siehe `rel-tueren-terminal.md` | Rahmen | `pr-369/paket-rel-terminal` | erledigt, gemergt `870328d8b` |
| STUDIO-1 | `StudioHandoffStrip.vue`, `src/renderer/src/stores/studio-handoffs.ts` | Rahmen | nicht gemeldet | nachgeprüft auf `73872cdf8` (`pr-369/paket-studio-1`), gemergt `72fea9733` |
| REL-58, REL-62 | `tests/lint/rahmen-liste.ts`, siehe `release-rahmen-regeln.md` | Rahmen | `pr-357/befunde-messung` | nachgeprüft auf `6b9e96ab1`, gemergt `9ee022b79` |
| REL-56, 65, 66, 71 | siehe `release-rahmen-*.md` | Rahmen | `pr-357/befunde-doku` | nachgeprüft auf `9edad43a5`, gemergt `9ee022b79` |
| REL-69, 74 bis 76 | siehe `release-rahmen-*.md` | Rahmen | Folgetickets | als Tickets angelegt auf `9edad43a5`, geprüft, gemergt `9ee022b79` |
| TICKET-8 bis 10 (P2) | siehe `ticket-urteile-rahmen-m1.md` | Rahmen | `pr-357/befunde-umweg` | nachgeprüft auf `fefe1b8d2`, gemergt `9ee022b79` |
| TICKET-11 (P2) | `scripts/lib/app-frame.mjs`, `docs/architecture.md` | Rahmen | `pr-357/befunde-listenname-umzug` | nachgeprüft auf `e8a11709b`, gemergt `68afc9ecd` |
| REL-80 bis 83 | siehe `release-rahmen-module.md`, „Nachprüfung“ | Rahmen | Folgetickets | offen, älter als das Paket, von mir nicht gegengeprüft |
| REL-78, 85, 86 | Ticket 17; terminal/82; app-rahmen/144 | Rahmen | `pr-357/befunde-rel-78` `dc384e555` | gelesen, darf mit `8ca2230b5` gemergt werden. REL-78 ist eine Frage an den Nutzer (A21, zwei erwartete Texte in `check-push.test.ts`), hält M1 nicht auf: keine `expect(`-Zeile ist geändert |
| REL-63, 77 (P1) | Abgleich mit #351 | Rahmen | nach dem abgeglichenen Umbau | wartet |
| REL-13, 15, 25, 34, 47 | siehe `doku-buendel-und-einordnung-79.md` | Bau Umbau | `pr-369/agenten-zugriff-31` | nachgeprüft auf `654e9eefd`, darf gemergt werden |
| REL-35, 37 | `specs/baubericht.md`, ADR 0033 | Umbau | `pr-369/stand` | weg, nachgeprüft auf `f4e79f6cb` |
| REL-1 (E252) | `src/main/agents/journal.ts` | Improvement | `pr-369/befunde-agent-fenster` | nachgeprüft auf `a8a26082f`, gemergt `2d25f322d` |
| REL-6 (E253), REL-8 | `src/shared/i18n/*/page-context.ts`, `src/shared/i18n/*/agent-messages.ts` | Improvement | `pr-369/befunde-agent-texte` | nachgeprüft auf `6457903c8`, gemergt `728804936` |
| REL-17 (E254) | `scripts/project-kit/run.ts` | Improvement | `pr-369/befunde-kit-akte` | nachgeprüft auf `f3f547150`, Merge mit KIT-13 |
| MAIN333-2, RAHMEN351-1 bis 3 (P2) | siehe `rahmen-main-351.md` | Rahmen | auf `pr-357/main-351` | offen; RAHMEN351-1 vor dem Merge |

**Befunde REL-1 bis REL-54** stammen von der Release-Sitzung (`release-*.md` auf `pr-369/release`), Beleg und Vorschlag stehen dort. REL-3 und REL-4 habe ich selbst bestätigt, die übrigen nicht gegengeprüft. REL-44 ist Teil von STATIK-1. REL-38 ist mit E255 entschieden.

**Frühe Läufe auf dem Prüfstand** hat der Nutzer am 25. Dezember 2026 erlaubt, wo sie nötig sind. Ein solcher Lauf ist kein Urteil „frei“; Haken und Übertrag warten weiter auf null offene P0 und P1.


**Gemeinsame Dateien:** Das Bündel `packages/project-kit/kit.mjs.txt` baut jede Sitzung neu, die Leser oder Befehle ändert. Nach dem letzten dieser Merges baut es die Umbau-Sitzung noch einmal. An `docs/breaking-changes.md` hängt jeder nur seinen Eintrag an. STATIK-1 und AGENT-1 bis 3 liegen in denselben Dateien und gehören darum in eine Hand.

## Erledigt (nachgeprüft)

| Befund | Commit |
| --- | --- |
| Sichere Türen 1 bis 4 | `0ad887390` |
| GERUEST-1 bis GERUEST-3 | `1780e4b0a` |
| KIT-N1 | `26cbbac3e` |
| TYPEN-1, TYPEN-2 | `01813f234`, `b10edfa63` |
| KERN-1 bis KERN-3 | `b64833644`; KERN-3 nicht auf einem Mac |
| GLIEDER-1, GLIEDER-2 | `300bab218` |
| GLIEDER-N1 | `c58a2588e` |
| V1, B1, B2 | `9c4ade255` |
| IMPORTEURE-1, 3 bis 6, NACHARBEIT-1 | `c4d295ffc` |
| IMPORTEURE-2 | `d0f6c1f47` |
| V4 | `b620a65c8` |
| FORMAT-1 | `f7e1724df` |
| TERMINAL-1 bis TERMINAL-5 | `3f5019993` |
| KERN-N1, KERN-N2 | `a7224967b` |
| NACHARBEIT-2, NACHARBEIT-3 | `931bd6965` |
| SPUR-1 bis SPUR-3, KIT-3, KIT-4 | `de3d09fc5` |
| AGENT-4, AGENT-5 | `3e109580a` |
| KOPPLUNG-N1, KOPPLUNG-N2 | `333d473f8` |
| TERMINAL-N1 bis TERMINAL-N3, KERN-N3 | `f8775a86c` |
| ECS-1 bis ECS-4, ECS-6 | `228ab20cb` |
| STATIK-1, Teil des Umbaus | `1d625b1fe`, `e74ea3394`, `ca6163cff`; `quality:static` folgt auf dem gemeinsamen Stand |
| NACHARBEIT-N1, NACHARBEIT-N2 | `6edd5ed01` |
| NACHARBEIT-N3 | `cda558bca` |
| MAIN333-1, MAIN333-3 | `e4616fe17` auf `pr-357/main-333`; ob die Streichung aus Entscheidung 80 nach Ticket 62 gehört, klärt der Entwurf mit dem Nutzer |
