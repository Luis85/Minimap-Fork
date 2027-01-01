# Bericht der Konformitätsprüfung

`docs/review/architektur-soll-ist-<JJJJ-MM-TT>.md`, je Prüfung eine Datei. `npm run architektur` erkennt an Namen und Datum, wann die nächste fällig ist, und an der Überschrift „Verbesserungsplan“, ob es einen gibt; darum beides genau so schreiben. Beispiel für Befunde: [23. Dezember 2026](../../../../docs/review/architektur-soll-ist-2026-12-23.md).

```markdown
# Architektur: Soll und Ist

Stand <Datum>, auf `<Commit>`. Umfang: <ganzer Abschnitt oder Ebenen>. Letzte Prüfung: <Link>.

## Ergebnis

<Höchstens fünf Sätze: Hält die Architektur? Besser oder schlechter als beim letzten Mal? Was zuerst?>

| Ebene | Regeln | Hält | Abweichung | Nicht geprüft |
| --- | --- | --- | --- | --- |

## Befunde

| Nr. | Art | Soll | Ist, mit Datei und Zeile | Beleg | Ticket |
| --- | --- | --- | --- | --- | --- |

## Seit der letzten Prüfung

| Befund | Stand |
| --- | --- |

## Kennzahlen

<Ausgabe von `npm run architektur -- --metriken`, Abschnitt „Kennzahlen“, samt der Zeile `<!-- kennzahlen: … -->`; dazu ein Satz, was sich warum bewegt hat>

## Verbesserungsplan

| Nr. | Schritt | Hilft Treiber | Ticket | Woran man es sieht | Am Zug |
| --- | --- | --- | --- | --- | --- |

Bewusst nicht: <was liegen bleibt, je mit Grund>

## Grenzen

<Was nicht geprüft oder nur vermutet ist, welche Systeme fehlen>
```

- **Art:** `Abweichung`, `Fehlt noch`, `Druckstelle` oder `Ziel überholt`.
- **Beleg:** `nachgelesen` (der ganze Weg im Code), `gemessen` (Befehl mit Ergebnis) oder `vermutet`.
- **Stand:** `gelöst`, `offen` oder `nur dem Wortlaut nach gelöst` (die Datei gibt es, der alte Weg wird weiter benutzt).
- **Kennzahlen** sind Hinweise, wo man hinsieht, kein Ziel und kein Befund für sich. Aus der Zeile `<!-- kennzahlen: … -->` liest der Befehl den Vergleich für den nächsten Bericht; darum unverändert übernehmen.
- Ein alter Bericht bleibt, wie er war. Ein Verbesserungsplan gilt, bis der nächste Bericht ihn ablöst.
