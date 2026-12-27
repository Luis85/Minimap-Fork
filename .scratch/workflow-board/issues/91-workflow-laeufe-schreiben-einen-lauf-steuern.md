---
stage: verify
---

# 91: Workflow-Läufe schreiben: einen Lauf steuern

**What to build:** Ein Aufrufer mit `control` steuert einen Lauf ohne Fenster: pausieren, fortsetzen, stoppen, abbrechen, neu starten, abzweigen, ausgleichen, eine Frage beantworten, einen Auftrag wiederholen, einen unklaren Auftrag abgleichen und einen Eingreifer überspringen.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, 90

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 116, 123, 143, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (1): `workflowRuns.control`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B10. Präfix der Operationen: `workflows.*` (E146).

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143)

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · tests/unit/main/app/workflow-steering.test.ts je Art über die Route des Fensters und die CLI; tests/unit/main/app/serve-core.workflow-steering.test.ts (CLI ohne Fenster) · 99818a56
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Kommentar „vor dem Bau“ und Nachtrag B10 „starten und steuern“ der Tabelle, ein eigener Commit vor dem Bau · 99dd3714
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · tests/unit/main/app/serve-core.workflow-steering.test.ts: zwei Ordner im selben Profil, kein Fenster; jede Art kennt den fremden Lauf nicht · 99818a56
- [x] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · tests/unit/main/app/workflow-steering.test.ts: Stufen, Agent und Client, Journal nicht zu schreiben (auch mit Wurf), zwei Schreiber zugleich · 99818a56
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · tests/unit/main/app/workflow-steering.test.ts „das Steuern erscheint im Strom der Läufe“ · 99818a56
- [x] `workflowRuns.control` wird je Art eine Operation (E116): `pause`, `resume`, `stop`, `cancel`, `restart`, `fork`, `compensate`, `answer`, `retry`, `reconcile` und `intercept` mit `skip`. `intercept` mit `authorize` gibt es hier nicht; die Zustimmung erteilt 89.
  - Prüfung: standard · Test je Art über Fenster und CLI · manual
  - Beleg: test · tests/unit/main/app/workflow-steering.test.ts: zehn Arten über Fenster und CLI, `answer` nur über das Fenster (E317); „intercept nimmt kein authorize“ · 99818a56
- [x] Ein unzulässiger Übergang antwortet mit einem Grund der bestehenden Liste (etwa `invalidTransition`, `unsafeRestart`, `effectPending`, `held`); Lauf und Journal bleiben unverändert.
  - Prüfung: critical · Test je Grund gegen das Laufjournal · manual
  - Beleg: test · tests/unit/main/app/workflow-steering.test.ts „Ein unzulässiger Übergang“: zehn Gründe, dazu conflict, missing, unavailable und corrupt je Art, jeweils mit unverändertem Journal · 99818a56

## Comments

- 2026-12-26 (vor dem Bau, am Dienst `workflowRuns` bestätigt): schreibend mit `control` stimmt für `workflowRuns.control`; `intercept` mit `authorize` ist seit 89 weg. Der Eintrag wird elf Operationen: `workflows.pause`, `resume`, `stop`, `cancel`, `restart`, `fork`, `compensate`, `answer`, `retry`, `reconcile` und `intercept` (mit oder ohne `skip`). Antwortform Ergebnis mit der Kennung des Laufs, bei `restart` und `fork` der neue; den Lauf danach zeigt `workflows.watch-runs`.
  - Jede nennt den Lauf (`runId`) und den Prüfpunkt, den der Aufrufer sah (`sequence`). Ist der Lauf weiter, antwortet sie `conflict`; nur `fork` nimmt einen früheren.
  - `intercept` ohne `skip` prüft nur noch einmal. Es gehört dazu, weil das Fenster es anbietet.
  - Geschrieben wird allein das Laufjournal, je Prüfpunkt in einem Zug.
- 2026-12-26 (gebaut, Abweichungen und Grenzen):
  - In einer Umgebung, die nicht offen ist, gehen nur `pause`, `stop` und `cancel`; die übrigen antworten `environment-not-open`, weil dort niemand den nächsten Auftrag ausführte.
  - `invalid-definition` und `invalid-state` stehen in den Gründen, haben aber keinen eigenen Test: Sie entstehen nur aus einem Journal, dessen Stand nicht zu seiner Definition passt.
  - `tests/unit/main/agent-api/door.test.ts` verlangte, dass keine Operation „stop“ in der Kennung trägt; gemeint ist das Beenden des Kerns. Er nennt jetzt wörtlich `workflows.stop` als einzige.
  - Nicht geprüft: E2E und das echte Fenster.
- 2026-12-26 (offene Frage, hält den Bau nicht auf): `workflows.answer` lässt einen Agenten mit „Steuern“ auch die Bestätigung geben, um die ein Lauf einen Menschen bittet: einen Freigabeschritt (`human`) oder das `confirm` vor einem Dienst, der nach außen wirkt, auch vor einer Rücknahme. So steht es in E116 und im sechsten Kriterium, und so ist es gebaut. Ein Agent, der selbst in dem Lauf arbeitet, könnte damit seine eigene Arbeit freigeben. Empfehlung: Solche Freigaben wie das Erteilen dem Menschen vorbehalten (`denied` für jeden anderen) und `workflows.answer` nur für die übrigen Fragen öffnen. Das braucht eine Entscheidung im Plan.
- 2026-12-26, unabhängige Prüfung, zwei Befunde behoben:
  - In einer Umgebung, die nicht offen ist, antworteten `pause`, `stop` und `cancel` immer `unavailable`, sobald ein Geheimnis für Workflows hinterlegt war. Jetzt wartet das Steuern, bis die Geheimnisse gelesen sind.
  - `workflows.resume` löste ohne Fenster keinen Halt der Fastlane. Jetzt geht es, wenn keine Session zu wecken ist. **Grenze:** Eine Session weckt Minimap nur mit einem Fenster, das die Umgebung zeigt (E312); sonst kommt `unavailable`, und die Beschreibung nennt den Grund.
- 2026-12-26, **Entscheidung des Nutzers** zur Frage oben (E317): Freigaben in Läufen gibt nur der Mensch.
  - `workflows.answer` nimmt das Tor nur vom Fenster an; jeder andere bekommt `human-only`. Eine Ausnahme für „übrige Fragen“ gibt es nicht, denn es gibt keine: Was ein Lauf nicht selbst beantwortet, ist immer eine Freigabe.
  - Der Umweg ist zu: Zweigte ein Agent einen wartenden Lauf ab, stand der Schritt im neuen Lauf auf „ungeklärt“, und `workflows.reconcile` mit `completed` ließ ihn weitergehen. Jetzt antwortet es dort `denied`, wenn der Schritt eine Freigabe verlangen kann: ein Schritt für einen Menschen, ein Auftrag (auch mit geprüften Bedingungen, an denen ein Label hängen kann), ein aufgerufener Workflow oder ein Dienst mit Bestätigung. Einfache Dienste und das Warten auf Uhr oder Ereignis gehen weiter, `failed` auch, solange der Schritt keinen Fehlerweg (`onError`) hat.
  - Unabhängig geprüft, Befunde behoben: Die Sperre fiel aus, wenn das Register der Rechte nicht lesbar war, und `failed` führte über einen Fehlerweg an der Freigabe vorbei. Beides ist mit Test zu.
  - **Grenzen:** Ohne Fenster wartet ein solcher Lauf, bis jemand eines öffnet. Wer hinter einer erteilten Freigabe abzweigt, übernimmt sie in den neuen Lauf. `workflows.intercept` mit `skip` übergeht weiter eine ausgefallene Prüfung, wie das siebte Kriterium es verlangt.
- 2026-12-26, **Entscheidung des Nutzers** (E319, über die Leitung): Hinter einer erteilten Freigabe zweigt nur der Mensch ab. Sonst liefe der freigegebene Schritt über Abzweigen, `failed` und `workflows.retry` beliebig oft, vielleicht über geändertem Code.
  - `workflows.fork` antwortet jedem anderen dort `denied`; davor bleibt es erlaubt. Als erteilt zählt eine Antwort, die nicht ablehnt oder zurückgibt, und ein ungeklärter Schritt mit Freigabe, den der Mensch als erledigt meldete. Die Uhr und Ereignisse zählen nicht.
  - Es gilt auch für einen Lauf, den der Mensch dahinter abzweigte; ist sein Ursprung nicht mehr lesbar, zählt die Freigabe als erteilt.
  - Tests je Aufrufer: `tests/unit/main/app/workflow-forks.test.ts`; die Regel: `tests/unit/shared/workflows/human-approval.test.ts`.
  - **Grenze:** Lag die Freigabe nur beim Aufrufer, zweigt ein Agent mit „Steuern“ den aufgerufenen Lauf weiter ab; dessen Workflow kann er auch direkt starten.
- 2026-12-26, unabhängige Prüfung von E319, drei Befunde behoben:
  - Gab der Mensch in einem **aufgerufenen** Workflow frei, erkannte `workflows.fork` das beim Aufrufer nicht. Jetzt zählt ein beendeter Aufruf als erteilt, wenn der aufgerufene Lauf eine Freigabe enthält oder nicht mehr zu finden ist (`calls.test.ts`).
  - Zweigte jemand **vor** einer benannten Entscheidung ab, deren ID ein früherer Schritt ermittelt hatte, nahm der neue Lauf die alte Antwort noch einmal. Ein abgezweigter oder neu gestarteter Lauf wartet jetzt auf eine neue, wie schon bei fester ID (`decision-wait.test.ts`). Das gilt auch für den Menschen.
  - Falsche Sperre: Eine abgelehnte Entscheidung und nicht erfüllte Bedingungen zählten als erteilt. Fehlt die belegte Auswahl, sagt jetzt die Fortsetzung des Schritts, ob er weiterging. **Erfüllte** Bedingungen zählen bewusst als erteilt, weil ein Label eines Menschen an ihnen hängen kann.
  - Warten mehrere Läufe zugleich auf dieselbe Entscheidung, gab eine Antwort alle frei, auch vorher abgezweigte. Das ist seit 94 zu, siehe unten.
- 2026-12-26, **Entscheidung des Nutzers** (E322, gebaut in 94): Eine Freigabe gilt nur für einen Lauf. Welche Antwort er nutzte, steht im Laufjournal, bevor der Schritt dahinter läuft. Jeder andere Lauf wartet auf eine neue oder korrigierte, auch wenn er dieselbe Kennung neu ermittelt, nach `restart`, nach einem neuen `start` und für den Menschen. Die Regel „ein abgezweigter oder neu gestarteter Lauf wartet immer neu“ von oben entfällt damit: Hat noch kein Lauf die Antwort genutzt, darf es auch ein abgezweigter.
