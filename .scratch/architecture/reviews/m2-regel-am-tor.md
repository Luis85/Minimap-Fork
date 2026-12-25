# agenten-zugriff/50: Kein Gesicht ruft einen Handler am Tor vorbei

Geprüft: `git diff 61381c435 c30d328f2` auf `c30d328f250625a11dc7556302b47cc7277e8081` (`pr-369/agenten-zugriff-50`, enthält 43), 25. Dezember 2026, allein gelesen. **Urteil: frei.**

| Kriterium | Stand |
| --- | --- |
| 1: direkter Import scheitert, Datei und Import genannt | belegt, mit vielen guten und schlechten Fällen |
| 2: Ausnahmen aus A3 als Liste in der Regel | belegt; ein Test hält die acht wörtlich fest, keine erlaubt heute einen Import |
| 3: Zeile in der Regeltabelle von `docs/architecture.md` | belegt |

- **Eigene Gegenprobe:** je ein echter Verstoß in `minimap-cli.ts` (Handler des Kerns) und `routes/view.ts` (Haupt-Teil einer Erweiterung). Beide gemeldet, mit Datei und Import.
- **Umfang:** nur Test und Dokumente, kein Produktcode. Die Regel schützt vor Versehen, nicht vor Absicht; ihre Lücken stehen im Ticket und im Kopf der Datei.
- **Läufe:** Probe-Merge aus `stand-m2` `c5b3a993f`, 43, 50, Notstopp, `befunde-akten-anzeige` und `fehler-aus-main`, alles ohne Konflikt: 1400 Regeltests, Typprüfungen, `quality:static` und `check:push` grün.
