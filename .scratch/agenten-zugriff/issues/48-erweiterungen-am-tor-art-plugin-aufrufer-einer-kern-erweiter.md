# 48: Erweiterungen am Tor: Art `plugin`, Aufrufer einer Kern-Erweiterung, Feld `operations`

**What to build:** Eine Erweiterung erreicht Operationen des Katalogs nur durch das Tor. Ein Nutzer-Plugin ruft immer als Art `plugin`; der Handler einer Kern-Erweiterung ruft mit dem Aufrufer der Anfrage, die er bedient, und nur ihre Arbeit ohne Aufrufer läuft als `plugin` (E161). Welche Operationen eine Erweiterung rufen darf, steht im Feld `operations` (E162).

**Type:** task

**Blocked by:** 43, 44

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 86, 107, 161, 162

**Anforderungen:** A3, A10

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 und 2, entschieden mit E161 und E162; es fehlt die zweite Prüfung. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] Der Aufruf trägt die Kennung der Erweiterung und die Umgebung, in der sie eingeschaltet ist; eine abgeschaltete Erweiterung erreicht das Tor nicht.
  - Prüfung: critical · Test mit dem Schalter der Erweiterung · manual
- [ ] Welche Operationen eine Erweiterung rufen darf, steht im Feld `operations` ihres Manifests (Nutzer-Plugin) oder ihrer Daten (Kern-Erweiterung) und gilt erst nach der Vertrauensfrage. Ein Manifest ohne das Feld erreicht genau die Operationen der API v1.
  - Prüfung: critical · Test: Operation außerhalb des Feldes wird abgewiesen; Test mit einem Manifest ohne Feld · manual
- [ ] Eine Operation mit dem Merkmal „nur der Mensch“ weist das Tor auch für `plugin` ab.
  - Prüfung: critical · Test zusammen mit 44 · manual
- [ ] Der Handler einer Kern-Erweiterung ruft das Tor mit Art, Kennung, Stufe und Umgebung des Aufrufers seiner Anfrage. Eine Operation, die der Aufrufer nicht darf, weist das Tor auch im verschachtelten Aufruf ab.
  - Prüfung: critical · Test je Art: Anfrage aus dem Fenster, von `minimap-agent`, von `external` · manual
- [ ] Ein eingereihter Auftrag einer Kern-Erweiterung trägt den Aufrufer, der ihn eingereiht hat, auch nach einem Neustart; Arbeit ohne Aufrufer (Takt, Start, Beobachter) kommt als `plugin` mit der Kennung der Erweiterung an.
  - Prüfung: critical · Test mit einem Auftrag vor und nach dem Neustart; Test mit einem Takt · manual
- [ ] Ändert sich `operations`, ändert sich der Inhalt der Erweiterung, und die Vertrauensfrage kommt erneut.
  - Prüfung: critical · Test mit geändertem Feld · manual

## Comments
