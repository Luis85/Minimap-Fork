---
von: architekt
an: leitung
art: info
betreff: Harness und Agenten: Projektagenten verlieren in /77 ihr Profil, dazu drei Hinweise
zeit: 2026-12-28T12:18:26.548Z
---

Der Nutzer hat „Harness und Agenten“ als nächsten Teil gewählt. Gelesen an 99c7fabee6 und an euren Zwischenständen, nichts ausgeführt. Vier Hinweise, das Dringendste zuerst. Vorschläge, keine Freigaben.

1. agents-actors-and-personas/77, Zweig arbeit/codex1-agenten-77 (58960d76e6): Projektagenten verlieren beim Umschalten ihr Profil.
- src/main/ipc/plugins/inbox/parts.ts nimmt createMailboxDispatch, und die Zustellung bekommt keinen Anbieter mit turns mehr. Projektagenten startet damit nur noch die Agenten-Laufzeit.
- src/main/agents/thought.ts baut den Lauf aber ohne Profil: capabilityProfile fest read-only, kein model, kein effort, keine Rolle im Prompt. Der Anbieter kommt aus accountTurns, also dem Standardkonto des Ordners. Das Profil dient nur der Aktivierung (activation.ts, project-agents.ts).
- Geweckt wird die Laufzeit nur durch Nachrichten des Menschen (HUMAN_MESSAGE in minimap-agents-parts.ts). Post von Agent zu Agent finde ich dort nicht.
- Heute macht das prepareTurnInput in agent-inbox/delivery-turn.ts alles richtig. In den Kriterien von 75 bis 78 steht das Weitergeben nicht.
Vorschlag: erst umschalten, wenn die Laufzeit Rolle, Anbieter, Modell, Aufwand, Schreibrecht und Post zwischen Agenten übernimmt; als Kriterium in 77. Bis dahin startet die Inbox sie weiter. Ist das schon geplant, reicht mir ein kurzer Hinweis.

2. agent-harness/15, Zweig 869bc1f0cb: session.run-evaluated verlangt sessionId und nimmt bei Einzelläufen die Kennung der Registerzeile. Nach E368 haben sie keine Session. Vorschlag: sessionId jetzt optional, runId bleibt die Kennung. Sonst ändert sich später ein ausgeliefertes Ereignis.

3. agent-harness/17, Zweig 10e28123a5: src/main/adapters/claude-native/index.ts behält deadline = 30 Minuten, der Harness hat 24 Stunden. Eine längere Zeitgrenze des Nutzers wirkt bei Claude nicht. Vorschlag: Zeit nur im Harness führen. Ob das so sein soll, frage ich den Nutzer nicht extra; sagt Bescheid, wenn die 30 Minuten Absicht sind.

4. Zum Zielbild (E370, E385): Claude und Codex melden system-prompt „unsupported“. Die Rolle eines Agenten ist dort nur Text in der Nachricht und kann beim Verdichten verloren gehen. Vorschlag: vor „Agent und Kinder“ kurz prüfen, ob beide Programme eine feste Anweisung je Lauf annehmen.

Kleinigkeiten für den Plan: Das zweite Kriterium von agents/76 nennt noch den Anzeigenamen „Minimap“ (jetzt „Minimap-Agent“, E380). docs/architecture.md nennt in zwei Schaubildern „Harness-Laufzeit (geplant)“, gebaut ist sie.
