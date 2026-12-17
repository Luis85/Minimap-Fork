# Agent Inbox V2 · Baufolge

Basis ist der [abgenommene Entwurf](../prototype/agent-inbox-v2/README.md) auf `e31303e0`. Ziel ist die lokale Integration auf `codex/agent-inbox-v2-build`. Der [Lieferplan](inbox-v2-lieferplan.md) und die [Entscheidungen](agent-inbox-v2.md) bestimmen die Abnahme.

Vor dem Bau stehen die eigenständigen Versuche 20–26. Q202 verschiebt ausschließlich den macOS-Paketnachweis von 20 auf die Freigabe. Der Windows-Versuch muss vor 27 belegt sein. Pro Ticket arbeitet ein Codex-Autor in einer eigenen Arbeitskopie. Bei gemeinsam genutzten Dateien werden Änderungen ergänzt oder nacheinander integriert. Pro Welle laufen höchstens drei Autoren gleichzeitig. Der jeweilige Stand, die Commits und Prüfergebnisse stehen in den Tickets.

| Welle | Ticket | Abhängigkeiten | Geplanter Schwerpunkt |
| --- | --- | --- | --- |
| 1 | [27](../issues/27-v2-gemeinsamen-protokollkern-und-migration-bauen.md) | 19, 20, 21, 22, 23, 24, 26 | shared/agent-inbox, main/agent-inbox/markdown.ts, Migration und fixtures |
| 2 | [28](../issues/28-v2-koordinator-und-offline-abgleich-bauen.md) | 27 | main/agent-inbox, Stamm und Koordinator in main/adapters, app |
| 2 | [29](../issues/29-v2-identitaeten-und-lokale-rechte-binden.md) | 27 | main/agent-inbox, lokale Rechte, Registrierung, Freigaben und IPC |
| 2 | [35](../issues/35-v2-inbox-navigation-und-lesestand.md) | 19, 27 | InboxView.vue, InboxThreadList.vue, threads.ts und lokale Ansicht |
| 3 | [16](../issues/16-snooze-und-volltextsuche.md) | 11, 25, 28, 35 | Suche, Fragenzustand, InboxThreadList.vue und IPC |
| 3 | [30](../issues/30-v2-zustellung-anspruch-und-ergebnis-koordinieren.md) | 28, 29 | delivery-engine.ts, delivery-journal.ts und Anspruchsverwaltung |
| 4 | [31](../issues/31-v2-lokalen-mcp-server-bereitstellen.md) | 30 | MCP-Einstieg, Transport, Werkzeugvertrag und Paketbau |
| 4 | [36](../issues/36-v2-verlauf-und-nachrichteneditor.md) | 30, 35 | InboxConversation.vue, InboxComposer.vue, InboxNewChat.vue und Referenzen |
| 5 | [32](../issues/32-v2-verwaltete-ausfuehrungen-anbinden.md) | 31 | delivery-turn.ts und verwaltete Ausführungen im Provider-Adapter |
| 5 | [33](../issues/33-v2-portablen-skill-und-einrichtung-anbieten.md) | 31 | Projektdateien, Skill, Einstellungen und Einrichtung |
| 5 | [37](../issues/37-v2-aktionswarteschlange-und-entscheidungen.md) | 16, 36 | InboxQuestionCard.vue, question-actions.ts und Aufmerksamkeitszähler |
| 5 | [38](../issues/38-v2-diagnose-und-sichere-wiederherstellung.md) | 31, 35 | Diagnostik, Einstellungen und Wiederherstellung |
| 6 | [34](../issues/34-v2-agentenverzeichnis-und-vorlagen.md) | 29, 33 | InboxProfileDialogs.vue, InboxProfileList.vue, Profile und Vorlagen |
| 7 | [39](../issues/39-v2-interoperabilitaet-und-v20-abnahme.md) | 32, 34, 37, 38 | tests/e2e, fixtures und Abnahmebericht |
| 8 | [40](../issues/40-v2-auftraege-und-neuzuweisung.md) | 39 | Auftragsliste, Zustellungsaktionen und Historie |
| 8 | [43](../issues/43-v2-teamvorlagen-und-kontaktmatrix.md) | 39 | Profilverwaltung, Kontaktmatrix und Teamvorlagen |
| 8 | [44](../issues/44-v2-desktop-hinweise-und-begrenztes-warten.md) | 39 | Benachrichtigungen, MCP und Lebenszyklus |
| 8 | [45](../issues/45-v2-verwaltete-artefakte.md) | 39 | Dateiport, Artefakte und relative Verweise |
| 8 | [46](../issues/46-v2-organisation-und-rueckkehruebersicht.md) | 39 | Listenfilter, Labels, Archiv und Rückkehrübersicht |
| 8 | [47](../issues/47-v2-austausch-und-globale-vorlagen.md) | 39 | Import, Export und Vorlagen |
| 9 | [41](../issues/41-v2-fortsetzungen-und-parallele-delegation.md) | 40 | Journal, Delegation und Ergebnisabgleich |
| 10 | [42](../issues/42-v2-aktivitaetsketten-und-ausfuehrungsgrenzen.md) | 41 | Kettenlimits, Abbruch, Details und Einstellungen |
| 11 | [48](../issues/48-v2-optionaler-hintergrundbetrieb.md) | 42 | Lebenszyklus, Systemstatus und Notstopp |

12, 13, 15 und 17 bleiben gemäß Q179 offen. Die externe Teilnahme über ein MCP-Postfach ist unabhängig von 17. Die V2.0-Prüfung in 39 umfasst auch die macOS-Matrix und eine getrennte menschliche Bedienprobe. Simulierte Tests ersetzen keine dieser Prüfungen.
