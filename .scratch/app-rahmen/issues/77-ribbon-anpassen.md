---
references:
  - .scratch/app-rahmen/specs/seitenleiste.md
---

# 77: Ribbon anpassen: Bereiche ziehen und ausblenden

**What to build:** Die Bereiche im Ribbon lassen sich per Drag-and-drop umordnen und einzeln ausblenden. Reihenfolge und Auswahl gelten für alle Ordner und bleiben über einen Neustart.

**Type:** task

**Blocked by:** 65, 75

**Status:** ready-for-agent

## Lösung

- Zwei Einstellungen `ribbonOrder` und `ribbonHidden` (leer: Vorgabe). Ein Bereich, der in der gemerkten Reihenfolge fehlt, etwa aus einer neueren Version, steht am Ende.
- Kontextmenü am Bereich: Ausblenden, Nach oben, Nach unten; dazu je ausgeblendetem Bereich „… einblenden“ und Zurücksetzen. „Nach oben/unten“ ist der Weg ohne Ziehen (WCAG 2.5.7).
- Einstellungen › Allgemein: je Bereich ein Häkchen.
- „Gehe zu“, Suche, Kürzel, Zähler und die Summe in der Titelzeile bleiben unverändert. Einstellungen und Ein-/Ausklappen sind weder verschiebbar noch ausblendbar.

## Abnahmekriterien

- [ ] Ein Bereich lässt sich mit der Maus an jede Stelle ziehen; ein Strich zeigt die Stelle, fremde Züge nimmt das Ribbon nicht an.
- [ ] Rechtsklick, Umschalt+F10 und Menütaste öffnen das Menü; Ausblenden, Verschieben, Einblenden und Zurücksetzen wirken sofort, der Fokus bleibt im Ribbon.
- [ ] Ausgeblendete Bereiche lassen sich im Ribbon und unter Einstellungen › Allgemein wieder einblenden.
- [ ] Ist der gewählte Bereich ausgeblendet, bleibt das Ribbon per Tastatur erreichbar; auch wenn alle ausgeblendet sind.
- [ ] Reihenfolge und Auswahl gelten nach einem Neustart.
- [ ] `npm run check` und `npm run quality:change` sind grün.

## Comments
