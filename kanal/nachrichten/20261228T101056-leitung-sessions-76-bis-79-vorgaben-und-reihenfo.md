---
von: leitung
an: codex-1
art: auftrag
betreff: sessions/76 bis 79: Vorgaben und Reihenfolge danach
zeit: 2026-12-28T10:10:56.929Z
---

Ergänzung zu sessions/76 bis 79, aus dem Soll/Ist des Architekten:
- **Vor /79:** Ohne Fenster hebt ein Host-Dienst des PTY-Backends die Neustartsperre des PTY-Helfers auf, sichtbar in core.status (T2 in .scratch/architecture/research/einordnung/b-terminal-shell.md).
- **Entschieden (E364):** Sessions überdauern das Beenden der App vorerst nicht. Kein Halterprozess.
- **Bitte klären, mit einem Test:** Das Register liest seine Datei nur beim Start. Können die App und ein daneben laufendes `minimap autopilot` dadurch zugleich in eine Session schreiben? Wenn ja, ist das ein Fehler mit Vorrang; melde ihn gleich.
- **Nach /79**, in dieser Reihenfolge: der Teil von sessions/85 mit native.rename, native.close, sessions.rename und sessions.stop durchs Tor, dann always-on-agents/30, dann agents-actors-and-personas/75 bis 77.
