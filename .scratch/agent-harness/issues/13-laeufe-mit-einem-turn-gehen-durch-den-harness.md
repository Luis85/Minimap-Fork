# 13: Läufe mit einem Turn gehen durch den Harness

**What to build:** Die Wege über `AgentTurns` (Inbox, Autopilot mit einem anderen Anbieter als der Vorgabe, Antworten ohne Schreibrecht, Gedanken der Minimap-Agenten) und die unabhängige Prüfung (`NativeAgentProvider.review`) laufen als Session mit einem Turn über den Harness.

**Type:** task

**Blocked by:** 10

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 46, 72

**Anforderungen:** A6

**Wartet auf:** Pull Request #352 (Inbox im Alltag) in `main` (E143): Er bringt eine weitere Implementierung von `AgentTurns` für Codex.

## Abnahmekriterien

- [x] Jeder dieser Läufe hat einen Eintrag im Session-Register mit seiner Herkunft und endet mit einem Ergebniswort.
  - Prüfung: standard · Test je Weg mit dem Fake-Anbieter · manual
  - Beleg: test · tests/unit/main/app/single-run.test.ts und tests/unit/main/sessions/independent-review.test.ts · alle fünf Wege mit Ersatzanbietern, Erfolg und Abbruch, keine Texte im Register · 602134f650
- [x] Das Verhalten der Aufrufer ist unverändert: Inbox, Interview, Ideation, Workflow-Assistent und Prüfung bekommen dieselben Antworten.
  - Prüfung: standard · Bestehende Tests dieser Bereiche laufen · manual
  - Beleg: test · tests/unit/main/agent-inbox/turn-outcome.test.ts, tests/unit/main/agents/thought.test.ts, tests/unit/main/providers/read-only-reply.test.ts, tests/unit/main/autopilot/provider-config.test.ts und tests/unit/main/ipc/plugins/studio-assistants/ · Antworten der Aufrufer · 8340e1ff0a
- [x] `AgentTurns.startTurn` hat außerhalb des Harness keinen Aufrufer mehr.
  - Prüfung: review · Suche im Code, Ergebnis im Kommentar des Tickets · manual
  - Beleg: review · src/main/ports/harness-turn.ts · Aufrufstellen im Hauptprozess geprüft, siehe Kommentar · 602134f650
- [ ] Antworten der Interaktionsseiten erreichen eine Session über `sessions.send` statt über `InteractionReach`, sobald agenten-zugriff/26 gebaut ist; bis dahin bleibt dieser Punkt offen und steht als Kommentar am Ticket.
  - Prüfung: review · Test oder Kommentar · manual

## Comments

**2026-12-25, neuer Aufrufer (REL-11):** Seit agents-actors-and-personas/71 rufen auch die Gedanken des mitgelieferten Agenten `AgentTurns.startTurn` (`src/main/agents/thought.ts`). Sie und die Zustellung der Inbox lesen den Ereignisstrom über einen gemeinsamen Leser, `readTurn` in `src/shared/turn-reader.ts`; er bekommt nur eine Funktion, die den Strom liefert, damit auch ein Wurf beim Start `unclear` ist; `startTurn` und der Abbruch bleiben bei jedem Aufrufer. Eigene Leser haben weiter die Antworten ohne Schreibrecht (`src/main/providers/read-only-reply.ts`) und der Autopilot (`src/main/autopilot/ticket-turn.ts`). Den Agenten hängt agents-actors-and-personas/78 an den Harness; das dritte Kriterium hier bleibt offen, bis auch das gebaut ist. Welches der zwei Tickets zuerst kommt, ist offen.

### 27.12.2026 · Einzelne Turns

- `rg '\.startTurn\(' src/main` findet für `AgentTurns` nur den Harness. `app-entry.ts` hält die Sperre beim Start der App. Die unabhängige Prüfung ruft den Anbieter in `harness-review.ts`. Die Gedanken des mitgelieferten Agenten sind bereits erfasst. Eine entzogene Freigabe und ungültige Antworten bleiben Fehler, auch nach einem späteren Ergebnis.
- Linux auf `8340e1ff0a`: 1.581 bestanden, 31 übersprungen. Zwei neue Fälle zu verweigerter Freigabe und ungültiger Antwort zunächst rot, mit `602134f650` im Nachlauf 31 bestanden.
- **Offen, Kriterium 4.** agenten-zugriff/26 steht in der Nachprüfung. `02e71a72ce` prüft den Anschluss an `sessions.send` mit einer ausdrücklichen Erlaubnis für genau ein Ereignis. Ein offenes Warten und das Abschalten ziehen den Hinweis zurück. Die Anwendung erteilt keine solche Erlaubnis. Dafür fehlen die Bedienung und die Erteilung aus #343 (Q28, E147). Der Umgebungsschalter allein darf keinen Lauf starten. Die Antwort bleibt am Controller abrufbar.

### 27.12.2026 · Nachprüfung 12:58 UTC

- `8c622bf6e1` hält beim Autopiloten Umgebung, Arbeitsordner und Worktree auseinander. Eine abgelehnte Freigabe bleibt ein Fehler. Fehlende, doppelte und fremde Bindungen des Assistenten zählen wie beim Leser als ungültig. Die vier Gegenproben waren zuerst rot, anschließend bestanden 77 Tests.
- `0272bbc2e9` und `1f0a7c5ee7` beenden beim Neustart unterbrochene Einzelturns mit `connection-lost`. Die letzten 100 abgeschlossenen Einzelturns haben eigene Plätze neben den 500 Gesprächen. 22 Tests bestanden, auch mit 600 unterbrochenen Läufen.
- `ace8e0351d` hält Einzelturns aus `sessions.list` und `sessions.watch` heraus. Zwei Gegenproben zuerst rot, dann alle 14 Tests grün. `694fb28c06` prüft die Verdrahtung über den echten Zusammenbau mit einem Ersatzanbieter.
- Linux auf `04298f1225`: 124 Tests grün, vier in `agent-pause.test.ts` rot (`expected [ [], [] ] to deeply equal …`, Zeile 168). Einzeln bei paralleler Last noch zwei rot (`Timed out in waitFor!`). Auf `1f0a7c5ee7` bei pausierter Typprüfung und pausiertem ESLint alle 14 mit unveränderten Fristen bestanden.

### 27.12.2026 · Zwei Kerne im selben Profil (Nachprüfung 14:13 UTC, mit /18)

App und Autopilot können dasselbe Profil nutzen (ADR 0059). Der offene Umschlag des Registers merkt sich je laufendem Einzelturn die Prozesskennung, getrennt von den streng geprüften Zeilen. Beim Start zählt nur ein nachgewiesenes Ende des Prozesses. Fehlt bei Altbestand die Kennung, ist der Zugriff verweigert oder die Kennung wieder in Gebrauch, bleibt der Eintrag offen. Beendete Turns verlieren die Zuordnung. Das Vergessen des Ordners nimmt sie ebenfalls mit.

Drei Gegenproben mit zwei Kernen waren vor der Korrektur rot, zwei weitere bei gleichzeitigem Umbenennen in beiden Schreibreihenfolgen. Ein bestätigtes Ende bleibt nun erhalten. Linux mit zwei simulierten Prozessen und dem echten Profiladapter, 97 Tests bestanden. Alle sechs Fälle in `session-owners.test.ts` einschließlich des zusätzlichen Profiltests sind grün.

### 29.12.2026 · Kriterium 4: Ja des Nutzers

- Der Nutzer beantwortete die Frage, ob seine Antwort den Agenten von selbst weiterarbeiten lassen darf, wenn der nicht mehr wartet, mit „Ja, von selbst“; es gilt am Handy und am Rechner. Anlass war sein Wunsch: „interaktionen müssen auch am handy über remote-control funktionieren, keine überraschungen für den user wenn er das gerät wechselt“.
- Damit wird aus der Erlaubnis für ein einzelnes Ereignis (`deliveryGrant`, Q28, E147) eine dauerhafte Regel. Gebaut in remote-control/432: `src/main/device-sessions/answer-delivery.ts` sendet den Hinweis über `sessions.send`; `InteractionReach` gibt es nicht mehr. Abgehakt wird das Kriterium nach der Prüfung von 432.
