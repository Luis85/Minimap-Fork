# AZURE-1: Eine Backlog-Datei hält den Hauptprozess nicht mehr an (azure-devops/20)

Geprüft: `git diff 21c7251f8 3f5eefffb` auf `3f5eefffbacc916441d8c47d27278d70cfbaf4d1` (`pr-369/befunde-azure-lesen`, enthält `stand-m2` 21c7251f8, sonst keinen offenen Branch), 25. Dezember 2026. Allein gelesen, kein zweiter Prüfer.

**Urteil: mergebar.** AZURE-1 ist weg.

- `readBacklogFile` und `readRelease` lesen mit `readYamlHead`, das Verschachtelung begrenzt. Der Zeittest fährt 37 Formen an der Grenze, dazu 60 gemischte und sieben Texte mit 16 MB. Hier dreimal allein und zweimal neben den Regeltests grün, die teuerste Form rund 0,2 s je Lauf.
- **Kriterien von Ticket 20:** 1 bis 3 belegt. Kriterium 4 fehlt noch: die Tabelle aller Aufrufe von `parse` und `parseDocument` unter `## Comments`.
- Keine Testzeile entfernt oder geändert.
- **Läufe:** 1296 Regeltests, alle Typprüfungen, `quality:static` und `quality:change` grün. 850 Tests zu Azure, Releases und `yaml-head` grün, 28 rot: `pull-request-landing`, `-merged-outside` und `-pairing`, auf `stand-m2` hier genauso rot (Git 2.43). E2E nicht gefahren.

## P2, owner improvement

- **M2-42:** *Ergebnis statt Ausnahme.* Neu durch die Behebung, nachgestellt: Eine Release-Datei mit `!!omap` und doppelten Schlüsseln gilt jetzt als lesbar, und `changedRelease` wirft statt `invalid-file`. Nichts wird geschrieben.
- **M2-43:** Das Speichern einer Release-Datei mit sehr vielen Schlüsseln wächst quadratisch, laut Improvement 0,7 s bei 4.000. Schon vorher; braucht nach Kriterium 4 ein Ticket.
- **M2-44:** Zwei Zeittests zu Umbrüchen von Windows sind laut Improvement auch ohne die Behebung grün und belegen sie darum nicht.
