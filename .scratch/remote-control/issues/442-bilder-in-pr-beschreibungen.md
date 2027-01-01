# 442: Bilder in PR-Beschreibungen am Handy zeigen

**What to build:** Verweist die Beschreibung eines Pull Requests auf ein Bild, das im lokalen Repository liegt, zeigt das Handy dieses Bild an seiner Stelle im Text. Zum Anzeigen wird nichts aus dem Internet geladen; fehlende PR-Bilder kommen beim normalen Abgleich mit GitHub per Git mit.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-155 · Verwandt: 12 (Pull Requests auf dem Handy), 373 (Pull Request sofort aus eigenen Daten), dateien/49 (Bildfreigabe in Dokumenten), native-pull-requests/25 (PR-Beschreibung mit Bild zuerst)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 29.12.2026: „Ich sehe keine Bilder in den PR Beschreibungen die von GitHub kommen“

Statt des Bildes steht in der Beschreibung nur ein Platzhalter mit dem Bildtext. Antippen bewirkt nichts.

## Was passieren sollte

Das Bild steht im Text, passt in die Breite und lässt sich antippen und groß ansehen, wie Bilder im Chatverlauf.

**Nutzen:** Beschreibungen beginnen in diesem Projekt absichtlich mit einem Bild (native-pull-requests/25). Ohne das Bild fehlt am Handy gerade der Teil, an dem man die Änderung am schnellsten beurteilt.

Der Nutzer am 29.12.2026: „wir müssen doch nichts laden? Wenn die verlinkte file bei uns vorhanden ist zeigen wir das bild an“

## Schritte zum Nachstellen

1. Am Handy im Backlog einen Pull Request öffnen, dessen Beschreibung ein Bild enthält, zum Beispiel #371 oder #414.
2. Zur Beschreibung gehen und sie, falls gekürzt, ausklappen.
3. An der Stelle des Bildes steht nur der Platzhalter.

## Ursache

**Belegt** (nur gelesen, Stand `origin/feature/idee-bis-backlog`): So gebaut, kein Ladefehler.

- `phone/components/pulls/PullOverview.vue` zeigt die Beschreibung als Nachricht; der Kommentar dort sagt „Verweise und Bilder inaktiv“.
- `preview/markdown-base.ts` macht aus jedem Bild einen Platzhalter (`span.image-note`) mit der Adresse als Attribut. In Dokumenten am Rechner ersetzt `use-document-images.ts` ihn durch das Bild, in `MessageText.vue` am Handy tut das niemand.
- Die Richtlinie der Handyseite erlaubt Bilder nur von der eigenen Adresse und als `data:` (`adapters/remote-control/index.ts`). Ein direkter Verweis auf GitHub würde also gesperrt.
- Die Adressen haben die Form `raw.githubusercontent.com/<Besitz>/<Repository>/<Commit>/<Datei>`. Commit und Datei reichen, um das Bild mit Git lokal zu lesen.
- `scripts/lib/pr-image.mjs` legt die Bilder auf GitHub unter `refs/pr-bilder/` ab, absichtlich außerhalb der Branches (native-pull-requests/25). `git fetch` holt sie deshalb nicht mit.
- **Gemessen** am 29.12.2026 im Repository des Nutzers: Zwölf Bilder in zehn Pull Requests, alle in dieser Form. Vier liegen lokal vor (#392, #414), acht nicht (#79, #284, #333, #336, #371, #384, #385, #390). `user-attachments` und `<img>` kommen nicht vor.

**Vermutet:** Lokal vorhanden sind die Bilder, die auf diesem Rechner erzeugt wurden. Ohne eigenen lokalen Verweis kann Git sie beim Aufräumen wieder entfernen.

**Nebenbefund:** Am Rechner zeigt `PrDescription.vue` die Beschreibung als reinen Text, also ebenfalls ohne Bilder. Das ist nicht Teil dieses Tickets.

## Abnahmekriterien

- [ ] Liegt das verlinkte Bild im lokalen Repository, erscheint es an seiner Stelle in der Beschreibung. Bei #392 und #414 sind auf dem Rechner des Nutzers alle Bilder zu sehen.
  - Prüfung: review · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Erkannt werden Adressen des eigenen Repositorys auf GitHub (`raw.githubusercontent.com/…`, `github.com/…/blob/…` und `…/raw/…`) mit Commit oder Branch. Verweise auf andere Repositories und Hosts bleiben Platzhalter.
  - Prüfung: standard · Test der Adressen
- [ ] Gelesen wird der Stand aus der Adresse, nicht die Datei im Arbeitsordner.
  - Prüfung: critical · Test mit geänderter Datei gleichen Namens
- [ ] Zum Anzeigen fragen weder Rechner noch Handy einen Host im Internet an, auch Git lädt nichts nach. Die Richtlinie der Handyseite bleibt, wie sie ist.
  - Prüfung: critical · Test am Hauptprozess, Test der Richtlinie
- [ ] Das Handy kann nur Bilder anfordern, die in der Beschreibung dieses Pull Requests stehen, keinen beliebigen Commit oder Pfad. Andere Dateiarten und zu große Dateien lehnt der Rechner ab.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Der normale Abgleich mit GitHub holt auch die PR-Bilder (`refs/pr-bilder/`) in einen eigenen lokalen Verweis. Danach sind auch die Bilder von #371 und #390 zu sehen, und Git räumt sie nicht weg.
  - Prüfung: critical · Test mit Bare-Repository, auch nach `git gc` · Nutzer
- [ ] Das Mitholen ändert die Git-Einstellungen des Nutzers nicht und taucht nicht als Branch auf. Fehlen solche Bilder auf der Gegenseite oder scheitert das Holen, läuft der übrige Abgleich normal weiter.
  - Prüfung: critical · Test mit Bare-Repository
- [ ] Fehlt das Bild lokal, zeigt der Platzhalter den Bildtext und sagt, dass es auf diesem Rechner nicht vorhanden ist. Kommt es mit dem nächsten Abgleich, erscheint es ohne Neuladen der Seite.
  - Prüfung: standard · Komponententest
- [ ] Der Text ist sofort da. Beim Erscheinen eines Bildes springt die Leseposition nicht.
  - Prüfung: review · Komponententest · Nutzer
- [ ] Ein Tipp öffnet das Bild groß, mit derselben Ansicht wie im Chatverlauf.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Es verhält sich in der App und am Server ohne Fenster gleich.
  - Prüfung: critical · Paritätstest

## Entscheidung

Der Nutzer am 29.12.2026 (a): Fehlende PR-Bilder kommen beim normalen Abgleich per Git mit. Dass das lokale Repository dadurch etwas wächst, ist in Ordnung.

## Comments

- 29.12.2026, Feedback: Angelegt. Annahmen: Gemeint ist die Detailseite am Handy; Bilder von GitHub laden ohne Nachfrage, weil auch die Beschreibung von dort kommt.
- 29.12.2026, Feedback: Nach dem Einwand des Nutzers umgeschrieben. Der erste Entwurf wollte die Bilder von GitHub abrufen; jetzt kommen sie aus dem lokalen Repository. Die Annahme zum Laden ohne Nachfrage entfällt.
- 29.12.2026, Feedback: Entscheidung a eingetragen, zwei Kriterien zum Mitholen ergänzt. native-pull-requests/25 hält die Bilder absichtlich aus normalen Klonen heraus; das bleibt so, nur Minimap holt sie zusätzlich.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“ auf die Empfehlung): kommt in 0.1.1,** nicht in #372 und nicht in 0.1.0.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.
- 01.01.2027, Product Manager: Zum Bau frei, keine Entscheidung offen. Paket in `.scratch/releases/specs/arbeitspakete.md`.
