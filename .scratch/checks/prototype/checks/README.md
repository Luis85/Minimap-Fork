# Checks: Pull Request, Freigabe, Laufzeiten

[Ticket 03](../../issues/03-clickdummy.md) · [Plan](../../spec.md)

`npm run clickdummy -- checks/checks` startet die Werkbank, `npm run clickdummy:build -- checks/checks` schreibt `dist/clickdummy.html`.

| Hash | Prüffrage |
| --- | --- |
| `#pull` | Ist klar, was lokal läuft, was fehlt und warum der Merge gesperrt ist? |
| `#freigabe` | Sehe ich, was sich geändert hat und was die Freigabe nicht abdeckt? |
| `#laufzeiten` | Sehe ich, wie lange ein Check dauert, seit wann er langsamer ist und wo die Zeit einer Gruppe bleibt? |

Stile und Knöpfe sind die der App, alle Checks, Commits und Läufe sind erfunden. Ein gestarteter Check besteht nach drei Sekunden. Die Umschaltung oben gehört zum Entwurf: Im Produkt steht der erste Teil im Bereich Checks eines Pull Requests, die Freigabe ist der Dialog dazu.
