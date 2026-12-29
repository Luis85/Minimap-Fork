# 442: Bilder in PR-Beschreibungen am Handy zeigen

**What to build:** Die Detailseite eines Pull Requests am Handy zeigt die Bilder aus seiner Beschreibung an ihrer Stelle im Text. Der Rechner holt sie; das Handy lädt weiterhin nichts selbst aus dem Internet.

**Type:** bug

**Status:** needs-triage

Meldung: FB-155 · Verwandt: 12 (Pull Requests auf dem Handy), 373 (Pull Request sofort aus eigenen Daten), dateien/49 (Bildfreigabe in Dokumenten), native-pull-requests/25 (PR-Beschreibung mit Bild zuerst)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 29.12.2026: „Ich sehe keine Bilder in den PR Beschreibungen die von GitHub kommen“

Statt des Bildes steht in der Beschreibung nur ein Platzhalter mit dem Bildtext. Antippen bewirkt nichts.

## Was passieren sollte

Das Bild steht im Text, passt in die Breite und lässt sich antippen und groß ansehen, wie Bilder im Chatverlauf.

**Nutzen:** Beschreibungen beginnen in diesem Projekt absichtlich mit einem Bild (native-pull-requests/25). Ohne das Bild fehlt am Handy gerade der Teil, an dem man die Änderung am schnellsten beurteilt.

## Schritte zum Nachstellen

1. Am Handy im Backlog einen Pull Request öffnen, dessen Beschreibung ein Bild enthält, zum Beispiel #371 oder #414.
2. Zur Beschreibung gehen und sie, falls gekürzt, ausklappen.
3. An der Stelle des Bildes steht nur der Platzhalter.

## Ursache

**Belegt** (nur gelesen, Stand `origin/feature/idee-bis-backlog`): So gebaut, kein Ladefehler.

- `phone/components/pulls/PullOverview.vue` zeigt die Beschreibung als Nachricht; der Kommentar dort sagt „Verweise und Bilder inaktiv“.
- `preview/markdown-base.ts` macht aus jedem Bild einen Platzhalter (`span.image-note`) mit der Adresse als Attribut. In Dokumenten am Rechner ersetzt `use-document-images.ts` ihn durch das Bild, in `MessageText.vue` am Handy tut das niemand.
- Die Richtlinie der Handyseite erlaubt Bilder nur von der eigenen Adresse und als `data:` (`adapters/remote-control/index.ts`). Ein direkter Verweis auf GitHub würde also gesperrt.
- Der Rechner kann fremde Bilder schon geprüft laden, mit Freigabe je Host (`main/explorer/external-image.ts`, `components/preview/ExternalImage.vue`, dateien/49).
- Unter den letzten 100 Pull Requests haben acht Bilder in der Beschreibung. Alle nutzen die Markdown-Schreibweise und `raw.githubusercontent.com`.

**Vermutet:**

- Der geprüfte Weg für Dokumente lässt sich auch für das Handy und den Server ohne Fenster nutzen.
- Direkt auf GitHub eingefügte Bilder (`github.com/user-attachments/…`, oft als `<img>`) brauchen eigene Behandlung: HTML bleibt hier Text, und bei privaten Repositories ist eine Anmeldung nötig.

**Nebenbefund:** Am Rechner zeigt `PrDescription.vue` die Beschreibung als reinen Text, also ebenfalls ohne Bilder. Das ist nicht Teil dieses Tickets.

## Abnahmekriterien

- [ ] Bilder in Markdown-Schreibweise von GitHub erscheinen in der Beschreibung an ihrer Stelle, ohne Nachfrage. Bei #371 und #414 sind alle Bilder zu sehen.
  - Prüfung: review · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Auch auf GitHub eingefügte Bilder (`user-attachments`, als Markdown oder `<img>`) erscheinen. Übriges HTML bleibt Text.
  - Prüfung: critical · Test der Darstellung mit fremdem HTML
- [ ] Der Rechner holt die Bilder. Die Richtlinie der Handyseite wird nicht gelockert, und das Handy fragt keinen fremden Host an.
  - Prüfung: critical · Test der Richtlinie, Test am Hauptprozess
- [ ] Das Handy kann nur Bilder anfordern, die in der Beschreibung dieses Pull Requests stehen, nie eine beliebige Adresse. Interne Adressen, Umleitungen dorthin, zu große Dateien und andere Dateiarten lehnt der Rechner ab.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Bilder anderer Hosts laden nicht von selbst. Der Platzhalter nennt den Host; ob und wie man sie freigibt, folgt dateien/49.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Zugangsdaten gehen nur an GitHub, nie an einen anderen Host oder ans Handy.
  - Prüfung: critical · Test am Hauptprozess mit Umleitung
- [ ] Der Text ist sofort da und wartet nicht auf Bilder. Beim Eintreffen eines Bildes springt die Leseposition nicht.
  - Prüfung: review · Komponententest · Nutzer
- [ ] Lässt sich ein Bild nicht laden, sagt der Platzhalter das, zeigt den Bildtext und bietet einen neuen Versuch an.
  - Prüfung: standard · Komponententest
- [ ] Ein Tipp öffnet das Bild groß, mit derselben Ansicht wie im Chatverlauf.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Es verhält sich in der App und am Server ohne Fenster gleich.
  - Prüfung: critical · Paritätstest

## Comments

- 29.12.2026, Feedback: Angelegt. Annahmen: Gemeint ist die Detailseite am Handy; Bilder von GitHub laden ohne Nachfrage, weil auch die Beschreibung von dort kommt.
