# Systemkontext ausprobieren

Neues Layout für das Systemkontext-Diagramm: das System in der Mitte, Personen darüber, Nachbarsysteme links und rechts. Plan: [Diagramme ohne laufende App](../../specs/diagramme-ohne-app.md), Ticket [69](../../issues/69-clickdummy-systemkontext.md).

- Mit Neuladen: `npm run clickdummy -- agent-driven-interactions/systemkontext`
- Als eine Datei: `npm run clickdummy:build -- agent-driven-interactions/systemkontext`, dann `dist/clickdummy.html` öffnen

| Hash | Was |
|---|---|
| `#bild` | das neue Bild, hell (Vorgabe) |
| `#bild-dunkel` | dasselbe mit den Farben der App |
| `#app` | dieselbe Anordnung in der echten Zeichnung der App (`C4Diagram.vue`) |
| `#bisher` | das Bild des heutigen Exports |
| `&last` | Webshop mit 18 Nachbarn |
| `&lange-namen` | lange Namen, Aufgaben und Aktionen |
| `&ein-nachbar` | das kleinste Modell |
| `&untereinander` | beide Richtungen und Verbindungen der Nachbarn untereinander |

## Echt und erfunden

- Echt: Modell, Prüfung (`readC4Model`), Auflösung, `C4Diagram`, `C4Legend`, bisheriger Export und die Wörter aus dem Katalog.
- Entwurf: `kontext-layout.ts`, `kontext-svg.ts`, `text-umbruch.ts`, ohne DOM, damit sie nach `src/shared/` umziehen können.
- Das Modell von Minimap ist von Hand geschrieben. Seine Quellen zeigen auf die Adapter, geprüft ist nur, dass es die Stellen gibt. Der Webshop und die Vertragsverwaltung sind erfunden.

## Grenzen

- Die Breite von Text ist geschätzt, nicht gemessen. Geprüft mit Segoe UI unter Windows.
- Eine Verbindung eines Elements mit sich selbst zeichnet der Entwurf nicht.
- In der App steht der Text des mittleren Systems oben links, im Bild in der Mitte. `C4Diagram.vue` ist unverändert.
