---
stage: verify
---

# 72: Board schreiben: Tickets ändern

**What to build:** Ein Aufrufer mit `control` ändert ein Ticket ohne Fenster: Kriterien, Prüfpläne, Status, Referenzen, Archiv und die Verknüpfung mit Sessions, je Art der Änderung eine Operation.

**Type:** task

**Blocked by:** agenten-zugriff/54, 73, 67

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 116, 124, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (1): `workflow.update`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B3. Präfix der Operationen: `board.*` (E146). Abweichung von der Erhebung: B3 ist geteilt, weil `workflow.update` nach E116 dreizehn Operationen wird; Features und Epics stehen in 80, `workflow.setFeatureAutopilot` in 86. `workflow.createTicket` steht in keiner Gruppe (67).

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `board-change-parity.test.ts`, `board-create-parity.test.ts` (gleiche Dateien über Fenster und CLI je Operation) und `serve-core.board-writing.test.ts` (Kern ohne Fenster) grün · ed0fbf33
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung in Commit 918b23c9 vor dem Bau: Kommentar im Ticket und Nachtrag in der Tabelle · 918b23c9
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.board-writing.test.ts` grün: zwei Ordner mit demselben Ticket, der fremde bleibt bytegleich; `board-handlers.test.ts` je Aufrufer · ed0fbf33
- [x] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · `board-change-parity.test.ts` (ohne Stufe, Ansicht, Sehen: nichts ändert sich), `board-create-parity.test.ts` „scheitert das Schreiben mittendrin“ und `workflow.board-changes.test.ts` (Abbruch durch den Aufrufer) grün · ed0fbf33
- [x] `workflow.update` wird je Art eine Operation (E116): `criterion`, `removeCriterion`, `criterionPlan`, `addCriterion`, `resolve`, `reopen`, `archive`, `restore`, `addReference`, `removeReference`, `status`, `linkSession` und `unlinkSession`. Die Art `stage` ist das Verschieben aus 67. Jede nimmt den gelesenen Stand `hash` und antwortet bei geändertem Stand mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Art über Fenster und CLI; Test mit veraltetem `hash` · manual
  - Beleg: test · `board-change-parity.test.ts` grün: 14 Arten über Fenster und CLI, je auch mit veraltetem Stand; `board-change-catalog.test.ts` · ed0fbf33
- [x] Zwei gleichzeitige Schreiber an derselben Ticketdatei verlieren keine Änderung: Jede Operation schreibt über denselben Weg wie das Board.
  - Prüfung: critical · Test mit zwei gleichzeitigen Schreibvorgängen · manual
  - Beleg: test · `board-create-parity.test.ts` „Fenster und CLI ändern dieselbe Datei“ und `workflow.board-tickets.test.ts` grün · ed0fbf33
- [x] Das Anlegen eines Tickets aus 67 nimmt für einen Bug die Angaben `bug` und Bilder als Bytes wie `workflow.createTicket` heute; die Route des Fensters ruft dieselbe Operation.
  - Prüfung: standard · Test: Bug mit zwei Bildern über Fenster und CLI, gleiche Dateien · manual
  - Beleg: test · `board-create-parity.test.ts` „ein Bug mit Bildern“ grün, dazu ein Bug mit Bild in `serve-core.board-writing.test.ts` · ed0fbf33
- [x] Das Anlegen eines Tickets nimmt `feature: null` wie `workflow.createTicket` (seit Pull Request #284): Das Ticket kommt ins Feature „Ohne Feature“, das bei Bedarf entsteht, und die Antwort nennt dessen Ordner. `board.show` nennt dieses Feature mit derselben Marke wie das Fenster (`withoutFeature`). Fehlt `feature` in der Eingabe, ist sie ungültig. `--feature <name>` bleibt in der CLI einfacher Text (Regel aus agenten-zugriff/54). Ist „Ohne Feature“ eingestellt, antwortet die Operation wie bei jedem eingestellten Feature.
  - Prüfung: critical · Test über Fenster und CLI: gleiche Dateien, mit und ohne vorhandenen Ordner; Test je Grund · manual
  - Beleg: test · `board-create-parity.test.ts` „ohne Feature“ grün, `--feature null` als Text in `serve-core.board-writing.test.ts` · ed0fbf33
- [x] Mehrere Aufrufe zugleich ohne Feature, auch neben einem Import, legen nur einen Ordner „Ohne Feature“ an und verlieren kein Ticket. Fenster, Operation und Import teilen sich dafür je Umgebung dieselbe Warteschlange (`serially` in `BoardState`).
  - Prüfung: critical · Test mit gleichzeitigen Aufrufen aus Fenster, CLI und Import in einem Ordner ohne „Ohne Feature“ · manual
  - Beleg: test · `board-create-parity.test.ts` „Fenster, CLI und Import legen nur einen Ordner an“ grün; ohne die Warteschlange scheitert er · ed0fbf33

## Comments

25. Dezember 2026 (workflow-board/67): `board.move-ticket` deckt neben `stage` (`column`) auch die Art `status` ab, ohne `wontfix`. Dieses Ticket ruft dafür denselben Handler (`src/main/agent-api/board/handlers.ts`) und baut keine zweite Operation.
- 2026-12-25 (Einordnung von #284): Die zwei letzten Kriterien neu. Nimmt `feature` auch `null`, liest die CLI das Flag ohne die Regel aus agenten-zugriff/54 als JSON-Text, und `--feature checkout` wäre ungültig. 67 ist gebaut und nimmt nur ein vorhandenes Feature; hier ruft die Route des Fensters die Operation, und sie braucht `null` für „Neues Ticket …“ im Release (`NewReleaseTicketDialog.vue`).
- 2026-12-26, vor dem Bau am Dienst bestätigt (`src/main/workflow/write-ticket.ts`, `src/shared/workflow/apply-change.ts`): `workflow.update` und `workflow.createTicket` sind schreibend mit `control`, Antwortform Ergebnis, und brauchen kein Fenster. Die Kennungen stehen im Nachtrag „Umzug von `workflow.update` und `workflow.createTicket`“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - `status` bekommt für Agenten keine eigene Operation, sondern bleibt `board.move-ticket` (Kommentar vom 25. Dezember). Das Fenster setzt aber auch `wontfix` und nimmt es zurück, und das darf nur der Mensch (WB67-WONTFIX in 67). Dafür entsteht `board.set-status` mit `callers: 'human'` (A2, A23); alles andere fragt das Fenster an `board.move-ticket`.
  - `resolve` bleibt nach E159 für alle Aufrufer bei `control`.
  - Der Eintrag im Prüfverlauf beim Wiederöffnen stand in der Route des Fensters. Er wandert in den Dienst, sonst fehlte er bei CLI und Agenten.
- 2026-12-26, gebaut (`ed0fbf33`):
  - Die Operationen antworten mit Pfad, Status, Spalte und neuem Stand, nicht mit dem ganzen Ticket: Eine Antwort über der Grenze sähe nach dem Schreiben wie ein Fehler aus. Das Fenster liest das ganze Ticket danach aus `board.watch`; hat inzwischen jemand anderes geschrieben, zeigt es schon dessen Stand.
  - Neu ist die Einzelheit `file` einer Ablehnung (Grund, Eintrag, was stehen blieb). Ohne sie verlöre das Fenster seinen Satz, welche Datei warum nicht ging; Agenten und CLI bekommen sie ebenso.
  - An der Warteschlange selbst war nichts zu ändern: Fenster, Operation und Import nehmen schon dasselbe `serially` aus `BoardState` mit demselben Schlüssel (`ensureWithoutFeature`). Neu ist der Test darüber.
  - Beim Wiederöffnen über eine Erweiterung (API v1) steht der Eintrag jetzt auch im Prüfverlauf, weil er im gemeinsamen Dienst entsteht.
  - Die Suite über Minimaps Datenordner kennt für Operationen, die Dateien berühren und nur dem Menschen gehören, die Angabe `human`; ihre Liste ist wörtlich (`board.set-status`).
  - `BoardLookupParts` ist nicht mehr exportiert, und `contract/workflows.ts` steht nicht mehr in der Liste der Module ohne Kopfkommentar (Rest aus 73).
- Frage: Bilder über die CLI. Die CLI nimmt die Eingabe nur als Argument, und Linux begrenzt eines auf 128 KiB, also ein Bild von etwa 95 KB; die Tür nimmt eine Zeile bis 8 MiB. Das Fenster schickt weiter fünf Bilder zu 10 MiB. Soll die CLI Dateien lesen (etwa `--images @bild.png`)? Das wäre eigener Code der CLI, darum hier nicht gebaut (E299). Empfehlung: ein eigenes Ticket in `agenten-zugriff`, das die Eingabe für alle Operationen aus einer Datei oder von stdin nimmt.
- Nicht geprüft: E2E, die laufende App, das Budget des Einstiegs (`npm run budget`) und Windows oder macOS. `quality:static` nennt noch `useAgentSteeringStore.follow` als ungenutzt; das stand schon vor diesem Ticket so da. Rot blieben `git-panel-native`, `package-sources` und `events.real-git`: Tests mit echtem Git, dessen Code dieses Ticket nicht berührt; dieser Container hat Git 2.43.

### 26. Dezember 2026: Unabhängige Prüfung, drei Befunde behoben

- `board.resolve-ticket` schloss auch ein Ticket, das der Mensch abgelehnt hatte (`wontfix`). Es galt dann als erledigt und gab abhängige Tickets frei. Für alle außer dem Fenster antwortet es jetzt `ticket-closed`, gegen den Stand, der geschrieben würde. Test: `tests/unit/main/app/board-change-parity.test.ts`.
- War die Datei nach dem Schreiben kurz nicht lesbar, meldete das Fenster die gespeicherte Änderung als nicht gespeichert. Jetzt liest es bis zu fünfmal nach. Test: ebenda.
- Dass die CLI Datei und Grund eines Schreibfehlers bekommt, prüfte kein Test. Jetzt `tests/unit/main/app/board-create-parity.test.ts`.
