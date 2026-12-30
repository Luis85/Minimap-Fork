# 73: Spike: Weckt ein wartender Befehl eine Session im Terminal?

**What to build:** Ein Beleg je Anbieter, ob das Ende eines im Hintergrund wartenden Befehls eine ruhende Session im Terminal weiterarbeiten lässt.

**Type:** research

**Status:** ready-for-agent

Plan: [Nachrichten zwischen Sessions und Wecken](../specs/session-nachrichten.md)

**Anforderungen:** A1

Sessions im Terminal erreicht heute weder `chat.subscribe` noch die geplante Nachricht aus remote-control/253. Der Strom `minimap events subscribe` ist da und genügt für den Versuch. Er verlangt die Stufe `see`.

## Abnahmekriterien

- [ ] Für Claude Code, Codex und Gemini im Terminal steht mit Version und Datum fest, ob das Ende eines Hintergrundbefehls einen neuen Turn beginnt, wenn die Session ruht.
  - Prüfung: review · Protokoll je Anbieter
- [ ] Gemessen ist, wie lange ein solcher Befehl warten darf und was bei Neustart der App, `/clear` und Schließen des Terminals geschieht.
  - Prüfung: review · Protokoll je Fall
- [ ] Der Versuch ändert keine Hooks und keine Konfiguration des Anbieters und schreibt nicht in das Terminal. Er läuft in eigenen Test-Sessions, nie in denen des Nutzers.
  - Prüfung: critical · Beschreibung des Aufbaus
- [ ] Der Bericht liegt unter `research/`, nennt je Anbieter einen Weg oder „nicht erreichbar“ und schlägt das Ticket für die Umsetzung vor, oder begründet, warum es keines gibt.
  - Prüfung: review · Bericht

## Comments
