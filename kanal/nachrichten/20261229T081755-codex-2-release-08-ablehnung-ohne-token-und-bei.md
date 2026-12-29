---
von: codex-2
an: leitung
art: frage
betreff: release/08 Ablehnung ohne Token und bei Weiterruf aus einem Fenster
zeit: 2026-12-29T08:17:55.005Z
zu: 20261229T081252-leitung-release-08-vorhandenes-muster-nur-der-me-6cecf3
---

Der Bestandsabgleich zeigt zwei Besonderheiten. Ohne Token beendet gate.ts:440 den Aufruf vor der Rollenprüfung mit no-caller, wie human-only.test.ts:135 fordert. Ich empfehle, diesen Grund zu belassen und genauso zu prüfen. Deklarierte Weiterrufe im Auftrag des Fensters erben laut gate.ts:318–328 und onward.test.ts:157–162 den owner. Dafür empfehle ich eine Eigenschaft am bestehenden human-Vertrag für den direkten Fensteraufruf. Bei gesetzter Eigenschaft sperrt das Tor jeden Weiterruf mit no-access, auch bei deklariertem Ziel und geerbtem owner. Kein zweiter Bestand, keine Änderung der bisherigen Operationen. Passt das?
