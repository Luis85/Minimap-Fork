---
stage: verify
---

# 89: Workflow-Läufe: Rechte erteilen und entziehen, Geheimnis speichern, Auslöser aktivieren, nur der Mensch

**What to build:** Die Rechte eines Workflows erteilen und entziehen, ein Geheimnis speichern und einen Auslöser aktivieren sind Operationen, die das Tor nur vom Fenster annimmt; das Erteilen ist vom Ausführen getrennt.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/44, 88, 78

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 123, 136, 143, 146, 151, 107

**Anforderungen:** A2, A4, A23

Einträge (3): `workflowRuns.revoke`, `workflowRuns.saveSecret`, `workflowRuns.activate`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B10. Präfix der Operationen: `workflows.*` (E146). Abweichung von der Reihenfolge „schreibend vor nur der Mensch“: Diese Gruppe steht vor 90, weil der Start ohne `keys` sonst im Fenster nichts mehr erteilen könnte. `workflowRuns.activate` bleibt nach E151 dem Menschen vorbehalten; `workflowRuns.testService` steht nach E123 in 90.

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143)

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · tests/unit/main/app/workflow-rights.test.ts, serve-core.workflow-rights.test.ts (CLI: human-only) und tests/unit/main/ipc/routes/workflow-runs.test.ts · 93eaca32
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Kommentar „vor dem Bau“ und Nachtrag B10 der Tabelle · 93eaca32
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · tests/unit/main/app/workflow-rights.test.ts: zwei Ordner mit gleichem Workflow, kein Fenster; serve-core.workflow-rights.test.ts · 93eaca32
- [x] Jede Operation trägt das Merkmal „nur der Mensch“: Das Tor nimmt sie nur von `owner` an und weist jeden anderen Aufrufer ab, auch mit `control`.
  - Prüfung: critical · Test je Operation und je Art von Aufrufer · manual
  - Beleg: test · tests/unit/main/app/workflow-rights.test.ts: Agent, eigener Lauf und Client mit Steuern; tests/unit/main/agent-api/human-only.test.ts · 93eaca32
- [x] Eine neue Operation erteilt die Rechte des Wirkungsplans einer Fassung (heute `keys` in `start`, `activate` und `testService`), die Rechte aufgerufener Workflows (`calls`) und die Zustimmung für einen Eingreifer (heute `authorize` in `control`). E123 nennt sie `workflowRuns.grant`; sie führt nichts aus.
  - Prüfung: critical · Test je Art der Erteilung: Register geändert, kein Lauf gestartet; Test je Art von Aufrufer · manual
  - Beleg: test · tests/unit/main/app/workflow-rights.test.ts „Erteilen“: Register geändert, kein Lauf · 93eaca32
- [x] `workflowRuns.start`, `activate`, `testService` und `control` nehmen kein `keys` und kein `authorize` mehr. Das Fenster erteilt zuerst und ruft dann; Starten, Aktivieren und Probelauf im Fenster arbeiten unverändert.
  - Prüfung: critical · Schemas im Diff; bestehende Tests der Läufe laufen; die betroffenen E2E-Journeys · manual
  - Beleg: test · tests/unit/main/workflow, tests/unit/main/workflows und tests/unit/main/app/workflow-*, dazu die E2E-Journeys 07 und 14 (Stufe `fake`, Linux, Deutsch) · af32fc57
- [x] Das Register der Freigaben liegt nur im Profil, und ist es unlesbar, gilt nichts als erteilt (E136). Der Wert eines Geheimnisses steht in keiner Antwort, keinem Protokoll und keinem Journal.
  - Prüfung: critical · Test mit unlesbarem Register: Start antwortet `denied`; Suche nach dem Wert in Antwort und Protokoll · manual
  - Beleg: test · tests/unit/main/app/workflow-rights.test.ts „Das Register“ · 93eaca32

## Comments

- 2026-12-26 (vor dem Bau, je Eintrag am Dienst `workflowRuns` bestätigt): „nur Mensch“ mit `control` stimmt für alle drei Einträge. Wirkung `write`, Antwortform Ergebnis.
  - `workflowRuns.revoke` wird `workflows.revoke`: leert die Erteilungen dieser Datei im Register, auch die für Probeläufe.
  - `workflowRuns.saveSecret` wird `workflows.save-secret`: verschlüsselt den Wert und legt ihn ins Profil; die Antwort ist leer.
  - `workflowRuns.activate` wird `workflows.activate`. Sie erteilt nichts mehr; ohne Erteilung antwortet sie `denied`.
  - Neu `workflows.grant` mit drei Arten unter dem Feld `right`: `version` (Wirkungsplan einer Fassung, dazu `calls`), `service-test` (nur dieser Schritt, nur für einen Probelauf) und `interceptor`.
  - Ein Probelauf bekam seine Rechte bisher unter der Kennung des Laufs, die beim Start entstand. Weil das Erteilen jetzt davor liegt, vergibt `workflows.grant` diese Kennung und antwortet mit ihr (`runId`), und `testService` startet den Lauf unter ihr. Ohne sie, oder für einen anderen Schritt, ist es `denied`. So bleibt eine Erteilung für einen Probelauf auf ihn beschränkt.
- 2026-12-26 (gebaut, Abweichungen und Grenzen):
  - Weil das Fenster zuerst erteilt, bleiben die Rechte stehen, wenn das Starten oder Einschalten danach aus einem anderen Grund scheitert (`inputs`, `loop`, `unattended`). Bisher wurde erst nach diesen Prüfungen erteilt. Der Mensch hat ihnen zugestimmt, und `workflows.revoke` nimmt sie zurück.
  - Ein Start prüft die Rechte noch einmal, nachdem die Eingreifer geurteilt haben: Wer sie währenddessen entzieht, verhindert den Lauf.
  - Ist das Register schon beim Öffnen unlesbar, antwortet der Start jetzt `denied` (vorher `unavailable`). Im Fenster steht weiter „nicht verfügbar“, denn dort scheitert schon das Erteilen.
  - Eine Erteilung für einen Probelauf, der danach nicht startet, bleibt im Register, bis jemand die Rechte der Datei entzieht. Sie gilt nur für die Kennung, die niemand sonst kennt.
  - `workflowRuns.start`, `testService` und `control` sind noch keine Operationen (90, 91). Ein Agent kann heute also nichts starten, auch nicht mit Erteilung.
  - Die CLI bekommt für alle vier Operationen `human-only`; „dasselbe Ergebnis“ aus dem ersten Kriterium heißt hier diese Ablehnung.
  - Nicht geprüft: E2E und das echte Fenster. Das sechste Kriterium bleibt darum offen, bis `ablauf-freigeben-und-ausfuehren` gelaufen ist.
- 2026-12-26, E2E auf af32fc57 unter Linux, Stufe `fake`: Journeys 01, 07 und 14, 49 von 49. Zwei Fälle mit schreibgeschütztem Ticket scheitern als root, weil root den Schreibschutz umgeht; ohne dieses Sonderrecht (`setpriv --bounding-set=-dac_override,-dac_read_search`) bestehen sie. Windows, macOS und die Stufe `real` sind nicht gelaufen.
