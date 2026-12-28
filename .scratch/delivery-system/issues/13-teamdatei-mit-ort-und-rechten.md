# 13: Teamdatei mit Ort und Rechten

**What to build:** Die Teamdatei sagt je Rolle, wo und mit welchem Anbieter sie läuft, und was das Team selbst mergen und schließen darf.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [Factory am Backlog](../specs/factory-am-backlog.md) · Entscheidungen F1, F2, F3

**Anforderungen:** A3, A6, A7, A13

**Wo:** `.claude/skills/product-team/` (`team.json`, `team.mjs`, Aufträge).

**Ort:** Neben „hier“, „cloud“ und „prompt“ gibt es „minimap“ für eine lokale Session, dazu den Anbieter als eigene Angabe.

**Rechte:** Mergen und Schließen sind zwei Schalter, beide aus, bis der Nutzer sie einschaltet. Eingeschaltet stehen die Bedingungen aus F1 und F2 wörtlich in den Aufträgen von Delivery Manager und Bauenden. Ausgeschaltet bleibt es beim heutigen Text: Beides gibt der Nutzer frei.

**Grenzen:** Kein Schalter lockert eine Prüfregel. Er ändert weder `AGENTS.md` noch laufende Teams. Aufträge begrenzen, sie erzwingen nicht: Der Schutz des Hauptzweigs auf GitHub muss dieselben Prüfungen verlangen, sonst lehnt `pruefen` das Einschalten ab oder sagt, dass es das nicht feststellen kann.

## Abnahmekriterien

- [ ] Ohne die neuen Angaben entsteht genau das Team von heute.
  - Prüfung: critical · Vergleich der erzeugten Aufträge · manual
- [ ] Beide Schalter sind in der Vorlage aus; der Skill fragt danach und nennt, was dagegen spricht.
  - Prüfung: critical · Test der Vorlage, Lesen des Skills · manual
- [ ] Mit eingeschaltetem Mergen nennt der Auftrag alle Bedingungen und Ausnahmen aus F1, mit Schließen die aus F2.
  - Prüfung: critical · Test je Bedingung · manual
- [ ] `pruefen` nennt, ob der Hauptzweig grüne CI vor dem Merge verlangt, oder dass es das nicht feststellen kann.
  - Prüfung: review · Test mit drei Fällen · manual
- [ ] Ein unbekannter Ort oder ein Schalter mit falschem Wert wird abgelehnt.
  - Prüfung: standard · Test · manual

## Comments
