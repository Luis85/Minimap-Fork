# 75: Flächen bei Aufnahmen vollständig melden

**What to build:** Bei einer Aufnahme für einen Agenten meldet das Fenster mögliche Dateiinhalte von sich aus. Nur eine geschlossene Liste nachweislich unbedenklicher oder vollständig erfasster Flächen ist ausgenommen. Der Hauptprozess prüft die Angaben und verwirft bei Unsicherheit das Bild.

**Type:** bug

**Blocked by:** –

**Status:** ready-for-agent

Blockiert Kriterium 13 von [65](65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md). Auftrag der Leitung vom 27.12., 04:11 UTC nach der Prüfung von [74](74-angedockte-begleiter-bei-aufnahmen-erfassen.md). A5 (persönliche Whiteboards) bleibt bei whiteboards/12.

## Abnahmekriterien

- [ ] A1 und A2. Die Dateiauswahl mit @, die Vorschau beim Überfahren eines Links und die Liste „Verweise“ sind erfasst, auch wenn sie nur zwischen den beiden Fragen der Aufnahme erscheinen.
- [ ] A3. Die Antwort nennt die Umgebung. Ein Wechsel während der Aufnahme oder eine abweichende Umgebung verhindert die Ausgabe des Bildes.
- [ ] A4. Auch bei einer Datei im Hauptbereich sind alle Seitenbereiche berücksichtigt.
- [ ] A6. Namen und Miniaturen von Anhängen im Chat sind erfasst. Die Grenze bei frei erzeugter Ausgabe im eigenen Terminal ist dokumentiert.
- [ ] A7 und A8. Jeder Feldinhalt ist ausdrücklich behandelt. Unbekannte Flächen, Seitenbereiche, Menüs, Popover, Vorschaukarten und Hinweise melden von selbst `other`. Ein Regeltest erzwingt die vollständige Behandlung und die geschlossene Liste der Ausnahmen.
- [ ] Tests mit synthetischen Daten belegen für jede betroffene Fläche den Schutz, den unbeteiligten Fall und die unveränderte Aufnahme durch den Besitzer. Die Sichtprüfung verwendet ausschließlich Testdaten.
