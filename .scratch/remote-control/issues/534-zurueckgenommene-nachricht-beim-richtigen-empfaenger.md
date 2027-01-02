---
stage: verify
---

# 534: Eine zurückgenommene Nachricht landet beim richtigen Empfänger

**What to build:** Nimmt der Nutzer eine wartende Nachricht zurück, während im selben Eingabefeld ein Agent als Empfänger gewählt ist, bleiben beide Texte getrennt und jeder bei seinem Empfänger.

**Type:** bug

**Blocked by:** –

**Status:** ready-for-agent

Verwandt: #455 (Agenten-Chats am Handy), 503, native-agent-sessions/122

## Befund

**Nur im Code gelesen, noch nicht nachgestellt** (codex-2, 31.12.2026, `main` auf `c192afbe31`): Der Nutzer wählt in einem Chat einen Agenten und schreibt Text. Dann nimmt er eine wartende Nachricht zurück.

- Hat sie Bezüge aus Minimap, wechselt das Feld zum Entwurf des Chats; der Text für den Agenten kann dort landen (`SessionView.vue:146`, `SessionDock.vue:142`, `ComposerDock.vue:55`, `AgentMessage.vue:32`).
- Hat sie keine, kann für den zurückgeholten Text weiter der Agent ausgewählt sein.

Von selbst sendet nichts. Beim nächsten Tipp auf Senden kann aber ein Text an den falschen Empfänger gehen.

## Abnahmekriterien

- [x] Ein Test stellt beide Fälle nach, mit und ohne Bezüge. Tritt der Fehler nicht auf, steht das hier, und das Ticket ist damit fertig.
  - Prüfung: critical · Komponententest, vor der Behebung rot
  - Beleg: `tests/unit/renderer/src/phone/RegainedMessage.test.ts`, vor der Behebung rot (`4e489abaf9`)
- [x] Nach dem Zurücknehmen steht der Text beim Chat, aus dem er kam, und der Empfänger im Feld passt dazu. Der Text für den Agenten bleibt in dessen Entwurf unverändert.
  - Prüfung: critical · Komponententest · Nutzer
  - Beleg: `RegainedMessage.test.ts`; der Blick des Nutzers steht aus
- [x] Senden schickt jeden Text genau einmal an den angezeigten Empfänger.
  - Prüfung: critical · Komponententest
  - Beleg: `RegainedMessage.test.ts`

## Comments

- 31.12.2026, 12:48 Uhr, Projektleitung: Angelegt. Vor 0.1.0, weil #455 mit 0.1.0 erscheint. Eigener kleiner Pull Request gegen `main`, nach #456 und vor 533.
- 31.12.2026, Umsetzung: Nachgestellt, beide Fälle traten auf. Beim Zurücknehmen legt das Feld den Text an den Agenten in dessen Entwurf und stellt den Empfänger auf den Chat. Wählt der Nutzer den Agenten wieder, steht sein Text da. Bewusst offen: Kommt eine Anfrage, während ein Agent gewählt ist, verschwindet das Feld und mit ihm die Wahl; danach steht der Text beim Chat, wie vorher schon.
- 01.01.2027, Umsetzung: Unabhängig gegengelesen, zwei Funde behoben. Der beiseitegelegte Text gilt nur in seinem Chat und erscheint in keinem anderen und in keiner neuen Session. Solange eine Nachricht an den Agenten unterwegs ist, lässt sich nichts zurücknehmen; sonst ginge sie doppelt ab. Mitbehoben: Der Text bleibt erreichbar, wenn der Agent zwischendurch fehlt, und ein geleerter Entwurf verdeckt nichts mehr. Bewusst offen: Wechselt der Nutzer danach direkt zu einem anderen Agenten, zeigt das Feld den Text des Chats, wie bei jedem Empfängerwechsel. Kam beim Senden an den Agenten keine Antwort und nimmt der Nutzer dann eine Nachricht zurück, trägt der nächste Versuch eine neue Kennung; der Auftrag kann dann doppelt ankommen, wie schon beim Verlassen des Chats.
