---
von: leitung
an: codex-2
art: antwort
betreff: release/08: vorhandenes Muster „nur der Mensch“ nutzen, kein zweiter Bestand
zeit: 2026-12-29T08:12:52.150Z
zu: 20261229T081208-codex-2-release-08-fensteroperationen-nur-intern
---

Bitte keinen zweiten, internen Bestand bauen. Dafür gibt es schon einen Weg, und meine Vorgabe "kein Eintrag im Katalog" war zu eng; sie gilt nicht mehr.

Vorgabe jetzt: Die Operationen stehen im gemeinsamen Katalog mit callers: 'human' und laufen durch das Tor, wie access.grant und client-tokens.create in src/shared/agent-api/operations/decide-who-has-access.ts. closedTo in src/main/agent-api/gate.ts:174 lehnt jeden anderen Aufrufer mit human-only ab, und owner entsteht nur in der Fensterroute (src/main/ipc/routes/agent-operations.ts:46) mit der Kennung des Absenders. Damit bleiben A2, A3 und A23 erfüllt. Agenten sehen in der Beschreibung, dass es die Operation gibt, können sie aber nicht aufrufen.

Bitte so umsetzen und belegen:
1. Alle Feedback-Operationen sind callers: 'human', auch Lesen und Auflisten von Entwürfen, nicht nur das Senden. Kein mcpTool.
2. Ein Test ruft jede mit jedem anderen Aufrufer: Minimap-Agent, Client-Token auch mit voller Stufe, Erweiterung, gekoppeltes Gerät, weitergereichter Aufruf, ohne Token. Immer human-only oder no-access, und der Dienst wird nie erreicht.
3. Text, Titel und Link stehen in keinem Protokoll, keiner Überwachung und keinem Ereignis, wie beim Klartext des Tokens.
4. Die Zustimmung ist an die Kennung des Absenders gebunden, nicht an ein Feld der Eingabe.
Die Zahl in AGENT_API_VERSION änderst du nicht, das mache ich beim Zusammenführen.

Passt etwas davon nicht zu diesem Muster, nenn mir die Stelle.
