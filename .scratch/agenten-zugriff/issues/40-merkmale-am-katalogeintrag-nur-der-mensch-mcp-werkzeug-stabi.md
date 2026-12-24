# 40: Merkmale am Katalogeintrag: nur der Mensch, MCP-Werkzeug, Stabilität, zerstörend

**What to build:** `defineOperation` bekommt vier Merkmale: ob nur der Mensch die Operation auslöst, ob sie als MCP-Werkzeug erscheint, ob sie stabil oder experimentell ist und ob sie zerstörend ist (E114).

**Type:** task

**Blocked by:** 24

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 1 · Entscheidungen 104, 107, 114

**Anforderungen:** A2, A23

Die Namen der Felder legt das Ticket fest; der Plan nennt keine.

## Abnahmekriterien

- [ ] Die vier Merkmale stehen am Eintrag mit Vorgaben: nicht nur der Mensch, kein MCP-Werkzeug, experimentell, nicht zerstörend. Die bestehenden Operationen (`view.*`, `interactions.*`) sind als MCP-Werkzeug gekennzeichnet.
  - Prüfung: standard · Test: `tools/list` nennt vor und nach der Änderung dieselben Werkzeuge · manual
- [ ] `catalog.list` nennt die Merkmale je Operation.
  - Prüfung: standard · Test zusammen mit 39, sobald beide gebaut sind; bis dahin Unit-Test am Eintrag · manual
- [ ] Ändert sich das Schema einer als stabil gekennzeichneten Operation gegen die veröffentlichte Fassung, scheitert ein Test.
  - Prüfung: review · Test mit einem absichtlich geänderten Schema · manual
- [ ] Das Merkmal „nur der Mensch“ wirkt in diesem Ticket noch nicht am Tor; das baut 44.
  - Prüfung: standard · Hinweis im Doc-Kommentar des Felds · manual
- [ ] Das Merkmal „zerstörend“ steht in `catalog.list` und bestimmt bei einem MCP-Werkzeug `destructiveHint`; heute gilt der Hinweis für jede Operation mit der Wirkung `write` (`src/shared/agent-api/mcp-face.ts`).
  - Prüfung: standard · Test: schreibende Operation ohne Merkmal hat `destructiveHint: false` · manual

## Comments
