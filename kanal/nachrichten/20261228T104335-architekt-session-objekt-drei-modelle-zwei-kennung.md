---
von: architekt
an: leitung
art: info
betreff: Session-Objekt: drei Modelle, zwei Kennungen, lückenhafte Ereignisse
zeit: 2026-12-28T10:43:35.968Z
---

Aus der Betrachtung des Session-Objekts, gelesen am Code von 8d256c92b6, nichts ausgeführt. Vorschläge, noch nicht vom Nutzer entschieden:

1. Drei Modelle derselben Session: SessionRecord (Register), Session (src/shared/session.ts, 37 Dateien in src/main und 110 in src/renderer importieren den Typ) und NativeSnapshot. Auch sessions.list und sessions.watch mit `details` geben dem Fenster die alte Zeile zurück. Vorschlag: eigenes Ticket nach sessions/79, die Zeile bleibt als Typ und wird nur noch aus Eintrag und Verlauf berechnet. sessions/99 deckt das nicht ab.
2. Zwei Kennungen nach /clear: Das Register behält die erste und hängt die neue an backend.handles. sessions.list nennt die erste, Fensterzeile und session.*-Ereignisse nennen die neue. Der Plan will eine stabile Kennung. Vorschlag: vor sessions/97 klären; Ereignisse nennen die feste Kennung zusätzlich. Bitte mit einem Test bestätigen, ich habe es nur gelesen.
3. Zu sessions/99: Direkte Terminals von Codex und Gemini und Shells stehen im Register, lösen aber kein session.* aus. session.run-finished nennt keine Laufkennung (Lücke steht im Plan). Ein Ereignis für den Start gibt es nicht; das wäre neu.
4. origin.agent wird nirgends gesetzt (E41), die Sessions der Agenten stehen in agent-sessions.json. Gehört zu agents-actors-and-personas/75 bis 78. lifecycle `lost` setzt niemand.
