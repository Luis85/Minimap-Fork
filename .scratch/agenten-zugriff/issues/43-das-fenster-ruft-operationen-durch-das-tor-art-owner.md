# 43: Das Fenster ruft Operationen durch das Tor (Art `owner`)

**What to build:** `Caller` bekommt die Art `owner` für die Verbindung eines Fensters; eine Route des Fensters ruft eine Operation des Katalogs, und das Tor behandelt den Aufruf wie jeden anderen, nur ohne Prüfung im Register der Zugriffe.

**Type:** task

**Blocked by:** 24

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84, 86, 107

**Anforderungen:** A3, A11, A26

Heute kennt `src/shared/agent-api/caller.ts` nur `minimap-agent` und `external`, je mit einem Ordner.

## Abnahmekriterien

- [ ] Nur der IPC-Weg eines Fensters erzeugt einen Aufrufer der Art `owner`, gebunden an die Umgebung des Fensters. Über Tür, CLI oder MCP kann kein Aufrufer `owner` sein.
  - Prüfung: critical · Test: ein Aufruf über die Tür mit jedem denkbaren Token ergibt nie `owner` · manual
- [ ] Das Fenster ruft eine bestehende Operation (etwa `view.show`) über einen Eintrag seines Vertrags, der auf den Katalog zeigt; der Handler ist derselbe wie für die CLI.
  - Prüfung: standard · Test: ein Handler, zwei Wege, gleiche Antwort · manual
- [ ] Der Renderer-Teil einer Erweiterung, der der Nutzer vertraut hat, gilt als `owner` (E86); der einer nicht vertrauten erreicht den Eintrag nicht.
  - Prüfung: review · Test mit einer vertrauten und einer nicht vertrauten Erweiterung · manual
- [ ] Der Aufschlag des Tors liegt im Median bei höchstens 5 ms je Aufruf (A26).
  - Prüfung: review · Messung im Test, Wert im Kommentar des Tickets · manual

## Comments
