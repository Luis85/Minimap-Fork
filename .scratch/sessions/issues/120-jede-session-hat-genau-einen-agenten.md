# 120: Jede Session hat genau einen Agenten

**What to build:** Jeder eigene Chat nennt seinen Agenten, fest für sein Leben. Ohne Wahl ist es der Standardagent `minimap`; vorhandene Chats bekommen ihn beim Umzug.

**Type:** task

**Blocked by:** 108, agents-actors-and-personas/76

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 7 · Entscheidungen 370, 376, 377, 385, 387

**Anforderungen:** A9, A11, A16, A22

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Das Feld `origin.agent` gibt es im Eintrag, aber niemand füllt es. Das Token eines Laufs nennt ohne eigenen Agenten schon `minimap` (`SESSION_AGENT_ID` in `src/shared/agent-api/caller-tokens.ts`), Erteilungen hängen daran und bleiben. Der mitgelieferte Agent `assistant` erbt nichts (E89).

## Abnahmekriterien

- [ ] Jeder Start setzt den Agenten im selben Schritt wie den Eintrag. Eine Änderung danach weist der Dienst ab, auch bei Fortsetzen, `/clear`, Umbenennen und Wechsel der Art.
  - Prüfung: critical · Test je Weg und je Versuch einer Änderung · manual
- [ ] Das Token eines Laufs und der Agent am Eintrag sind immer dieselbe Kennung. Weicht der Start davon ab, startet nichts.
  - Prüfung: critical · Test mit abweichender Angabe; Test: Erteilung an `minimap` gilt nicht für einen anderen Agenten · manual
- [ ] Vorhandene eigene Chats bekommen `minimap`; ihre Erteilungen wirken weiter. Der Umzug läuft einmal, übersteht einen Abbruch und ändert keine Datei im Projekt.
  - Prüfung: critical · Test mit Daten der Vorversion, Abbruch, zweimaligem Start und Rückweg · manual
- [ ] Eine fremde Session hat keinen Agenten und bekommt keinen durch das Auflisten. Lässt sich nicht sagen, ob eine alte Session eigen ist (104), gilt sie als fremd, bis der Nutzer sie fortsetzt.
  - Prüfung: critical · Test mit gefundenen und unklaren Einträgen · manual
- [ ] Ein eigener Agent im Terminal wird vor dem Start abgewiesen (E385).
  - Prüfung: critical · Test über Fenster, Katalog, Autopilot und Workflow · manual
- [ ] Der Chat zeigt den Agenten mit Namen; für `minimap` steht nichts Zusätzliches da. `sessions.list` und `get` nennen die Kennung.
  - Prüfung: standard · Komponententest; Test der Antworten · manual

## Comments

- 2026-12-28: Vom Architekten zu bestätigen: E377 gibt bestehenden Sessions `minimap`, eine fremde hat keinen Agenten. Für alte Einträge, bei denen sich das nicht unterscheiden lässt, wartet der Agent bis zum Fortsetzen.
- 2026-12-28: Offen, hält den Bau nicht auf: Kein Schritt sagt, wo der Nutzer für einen neuen Chat einen eigenen Agenten wählt. Empfehlung: eine Wahl im Composer vor dem Senden, als eigenes Ticket nach 112 und agents-actors-and-personas/77.
