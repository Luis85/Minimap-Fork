# 93: Terminals für Kern-Erweiterungen: einen Auftrag nur für den Menschen tippen

**What to build:** Das Studio tippt den Verweis auf einen Auftrag heute über `core.terminals` in die Eingabe einer laufenden Session. Daraus wird eine Operation des Session-Kerns, die nur der Mensch auslöst. Das Lesen der Prozessbäume baut 95.

**Type:** task

**Blocked by:** 69, 77, agenten-zugriff/44, agenten-zugriff/48, erweiterungen/95

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0, drei P1); offen sind Entscheidungen des Nutzers

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 92, 117, 127, 161, 194, 200, 86, 211, 216, 218

**Anforderungen:** A10, A24

Lücke L3 in Abschnitt 9 und Abschnitt 10 der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Belege am Code: `terminalForInput`, `beginPrompt` und `endPrompt` in `src/main/ipc/plugins/design-studio/studio-handoffs.ts:116-119`, das Tippen in `src/main/studio/handoff-queue.ts:162-180`. Kein Eintrag des Fenstervertrags: Die 17 Einträge von Terminal und Shell bleiben beim Fenster (E117). Entschieden ist: Mit `sessions.typePrompt` bekommt der Katalog die erste Operation, die in ein Terminal schreibt, mit dem Merkmal „nur der Mensch“ (E194); sie erreicht nur den Besitzer nach E86, nie ein Gerät (E211); der Kern hält den Auftrag, einen gespeicherten Aufrufer gibt es nicht (E216). ADR `0034` verbietet das Tippen Agenten weiter. Beim Nutzer liegt Vorschlag V12 der Einordnung: ob ein gehaltener Auftrag mit dem Fenster endet, das ihn gesendet hat. Es brauchen sie erweiterungen/78 und design-studio/39. `sessions.processes` stand bis zur dritten Fassung in diesem Ticket und ist jetzt 95, damit die zweite Probe nicht auf die erste Operation wartet, die in ein Terminal schreibt (E218).

**Wartet auf die dritte Prüfung des Entwurfs:** zweiter [Bericht](../../architecture/research/einordnung/m-zweite-pruefung-host-dienste.md), Befunde N1 bis N21. Die dritte Fassung der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md) arbeitet sie und die Entscheidungen E209 bis E218 ein; die Kriterien folgen ihr. Die dritte Prüfung vom 25. Dezember 2026 hat die dritte Fassung nicht bestanden: kein P0, drei P1 zur zweiten Probe und zu zwei Vorschlägen, die der Nutzer entscheidet ([Bericht](../../architecture/research/einordnung/o-dritte-pruefung-host-dienste.md)). Gebaut wird erst, wenn sie geklärt sind und der Nutzer das Gate freigibt.

## Abnahmekriterien

- [ ] `sessions.typePrompt` steht im Katalog, schreibend und mit dem Merkmal „nur der Mensch“: `gate.available`, `tools/list` und `catalog.list` nennen sie nur einem Aufrufer der Art `owner` (agenten-zugriff/44).
  - Prüfung: standard · Test: `catalog.list` je Art von Aufrufer · manual
- [ ] `sessions.typePrompt` tippt einen Text in die Eingabe einer laufenden Terminal-Session und schließt mit Enter ab. Sie trägt das Merkmal „nur der Mensch“: Das Tor nimmt sie nur vom Besitzer nach E86 an, also vom Fenster samt der Fenster-Teile vertrauter Erweiterungen (E194, E211). Nie erreichen sie `minimap-agent` und `external`, der Haupt-Teil eines Nutzer-Plugins und die Arbeit ohne Anfrage einer Kern-Erweiterung (beide Art `plugin`). Ein gekoppeltes Gerät erreicht sie auch nicht, auch nicht mit „Zusatzrechte“: Sie steht nicht in seiner festen Liste (E200); ein Gerät schreibt einen Auftrag über `remote.input` (agenten-zugriff/60).
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Die Tippsperre gilt: Tippt ein anderer, ändert sich die Eingabe oder ist die Session nicht frei, antwortet die Operation mit einem geschlossenen Grund und tippt nichts (A24).
  - Prüfung: critical · Test der Tippsperre · manual
- [ ] Mit `wait: true` antwortet die Operation bei einer belegten Session nicht mit dem Grund, sondern hält den Auftrag im Kern, bis das Terminal frei ist, und tippt dann: höchstens ein gehaltener Auftrag je Session (ein zweiter bekommt einen geschlossenen Grund), geprüft wird unmittelbar vor dem Tippen. Endet das Signal des Aufrufs, tippt der Kern nicht mehr. Gespeichert wird nichts: Nach einem Neustart hält der Kern keinen Auftrag, und einen gespeicherten Aufrufer gibt es nicht; was das Journal des Rufenden als wartend führt, bleibt zurückgehalten, bis der Mensch zustellt (E216).
  - Prüfung: critical · Test: Ein belegtes Terminal wird frei, der Auftrag wird getippt; Test mit zwei Aufträgen für eine Session; Test: Das Signal endet, nichts wird getippt; Test nach einem Neustart: kein gehaltener Auftrag · manual

## Comments
