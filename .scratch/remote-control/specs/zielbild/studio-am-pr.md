# Vom Clickdummy am PR zur Änderung in der App

**Produktentwurf vom 27.12.2026 für [#386](https://github.com/MichaelKayos/Minimap/pull/386).** Ein Beispiel führt durch die Arbeit. In der Chatliste sollen die offenen Fragen schneller auffallen. Du probierst eine andere Vorauswahl aus, holst Rückmeldung ein und entscheidest erst danach, welche Fassung in die App soll. Der PR hält die Gespräche, das Design und die Umsetzungsaufträge zusammen.

[Ausprobieren](../../prototype/zielbild/README.md) · [20 Schritte prüfen](user-flows.md#studio--clickdummy-am-pr-verbessern) · [Herkunft in der Projektkarte](projektkarte.md)

## Ein Durchgang am Handy

| Wo | Was du tust | Was danach feststeht |
| --- | --- | --- |
| B1 · Arbeitsstände | Mit `#Studio` beginnen und im Projekt Minimap den Beispiel-PR #386 öffnen. | B2 zeigt den aktuellen Entwurf, den letzten Auftrag und die zugehörigen Sessions. |
| B2 · PR | „Clickdummy öffnen“. An einem PR ohne Entwurf wie `#B2=p7` zuerst „Clickdummy anlegen“, Zweck prüfen und bestätigen. | Am PR hängt eine spielbare Fassung mit allen Beispielseiten. Das erste Anlegen nutzt die Remote-Control-Vorlage. |
| B9 · Seite | In C1 „Bearbeiten“. Beobachtung „Ich übersehe die Frage zum Testlauf“. Verbesserungsidee „Zuerst offene Fragen zeigen“. Bei „Beim Öffnen“ nur „Braucht dich“ wählen. | Der Entwurf verwendet den Filter von C1. „Auftrag ansehen“ zeigt vor dem Senden genau den Text für den Agenten. |
| C3 · Entwurfsarbeit | „Änderung beauftragen“. Auftrag verfolgen, bei Bedarf unterbrechen und am PR erneut starten. | Die bestehende Session des Clickdummys erhält den Auftrag. Eine neue Fassung zeigt nur die angeforderte Änderung. |
| B8 · Studio | Aus der Antwort „Entwurf prüfen“. Vorher und nachher öffnen. Eine Notiz mit „Nachbessern“ zurückgeben oder die geöffnete Fassung abnehmen und bestätigen. | Die Entscheidung gehört zu dieser Fassung. Der Agent kann sie nicht für dich treffen. |
| B8 → C3 → B6 | „Umsetzung planen“. Titel, Prüfziel und Agent prüfen. Die Planung starten, dann das Umsetzungsticket öffnen. | Beispiel für das Kriterium „Beim ersten Öffnen stehen nur Chats mit einer Frage in der Liste. Ein Tipp zeigt alle Chats.“ Das Ticket benennt seine Grundlage. |
| B6 → C3 | „Umsetzung starten“. Nach der Antwort „Ergebnis prüfen“. | Eine eigene Session legt das Ergebnis zur Prüfung vor. Im Beispiel bleibt das Kriterium offen. |
| B6 → B9 | Erst die abgenommene Fassung lesen, dann „App-Beispiel prüfen“. Filter umschalten. Über „Feedback“ Beobachtung und gegebenenfalls Idee getrennt am Ticket festhalten. | Die Rückmeldung behält Seite, Breite, Fassung und bei einem Ablauf den Schritt. Keine Notiz bestätigt einen Test. |
| B6 → B9 → B2 | „Im Entwurf öffnen“. Prüfen, ob der Vorschlag noch passt. Einen Folgeauftrag senden oder zum PR zurückgehen. | Ein neuer Entwurf darf parallel entstehen. Das bestehende Ticket führt weiter zu seiner abgenommenen Fassung. |

**Im Clickdummy** spielt dieselbe Vorlage auch die App-Prüfung. Das macht die Bedienung und den Rückweg prüfbar. Die Umsetzungs-Session ändert keine Projektdateien. Ein echtes Testergebnis braucht die gebaute App, den getesteten Stand und eine Beobachtung in dieser Umgebung.

**Nur einen Schritt ändern.** In B8 „User-Flows“ → UC3 → „Ablauf starten“. Den Test einmal erlauben. Im Chat bei Schritt 2 „Bearbeiten“ öffnen. „Nur dieser Schritt“ wählen und als Hinweis „Nächste führt zur Lieferadresse“ eintragen. Im neuen Stand fehlt dieser Hinweis bei der Freigabe und erscheint nach der Antwort. Nach „Nächste“ verschwindet er wieder. „Ganze Seite“ würde den gemeinsamen Stand von C3 verändern. Eine Anpassung am einzelnen Schritt ersetzt nur die geänderten Felder.

### Wenn eine andere Fassung eintrifft

- **Weiter an einer Seite arbeiten.** Am PR die aktuelle Fassung öffnen und an dieselbe Stelle gehen. Bei einer Rückmeldung vom Ticket führt „Im Entwurf öffnen“ dorthin. „Entwurf übernehmen“ zeigt die eigenen Änderungen in den Feldern. Nur die geänderten Felder wandern mit. Eigene Eingaben im neuen Entwurf sperren die Übernahme. Prüfen und Beauftragen bleiben getrennt.
- **Eine Notiz wiederfinden.** Eine noch offene Prüfnotiz steht unter „Fassungen“ bei ihrer Grundlage. Sie zählt weder als Rückmeldung an den Agenten noch als Abnahme der neueren Fassung.
- **Die Umsetzung fortsetzen.** Unter „Fassungen“ die abgenommene Fassung wählen und „Umsetzung für Fassung … planen“ öffnen. Angefangene Tickettexte und Prüfziele bleiben an der alten Abnahme. Bereits angelegte Tickets sind am PR unter „Prüfungen“ erreichbar.

## Ein PR, vier Reiter

- **Übersicht** öffnet die letzte Seite des Clickdummys oder das Studio. Sie nennt die laufenden Arbeiten, die Tickets und den Weg zu den Sessions. „Neue Session“ beginnt ein zusätzliches Gespräch am PR. Eine Nachricht an eine verknüpfte Session geht nur an dieses Ziel.
- **Änderungen** zeigt pro Fassung den vorherigen und den neuen Wert. Über die Fassung lässt sich die geänderte Seite öffnen. Der Dateivergleich der Plattform ist eine eigene Quelle.
- **Prüfungen** trennt die Abnahme des Designs, Rückmeldungen zum App-Beispiel und die CI des PR. Ein grüner Test beantwortet keine offene Designfrage. Ein Merge ersetzt keine Abnahme im Ticket.
- **Diskussion** zeigt Vorschlag, Entscheidung und Prüfnotiz je Fassung. Die Unterhaltung mit dem Agenten bleibt in C3. Das Beispiel veröffentlicht keinen Kommentar.

**Vorhandene Arbeit steuern.** An #41 ist ein Chat schon vor der ersten Änderung offen. „An Autopilot geben“ führt bei einer offenen Frage zu diesem Gespräch, auch wenn gerade eine neue Studio-Session dazugekommen ist. Am PR bleiben die bestehenden Tickets beim Autopiloten sichtbar. Die aus einer Abnahme geplanten Tickets startest du ausdrücklich im Studio. Eine Meldung vom Rechner über den Abschluss beendet im Beispiel den laufenden Auftrag. Die letzte Fassung bleibt lesbar. Eine verspätete Antwort erzeugt keine neue Fassung.

## Was das Studio am PR bereitstellt

| Artefakt | Im Clickdummy | Für die Umsetzung im Studio |
| --- | --- | --- |
| Sitemap | B8 sucht in [denselben Kennungen wie die App](../../prototype/zielbild/map.ts). Eine Zeile öffnet die Seite in B9. | Eine Seite hat ihre eigene ID. Beim Umbenennen bleiben Verweise und Kommentare erhalten. |
| User-Flows | B8 zeigt [dieselben Ziele und Schritte](../../prototype/zielbild/flows.ts) wie die Prüfhilfe. Einen Ablauf starten, bis zur fraglichen Stelle gehen und „Bearbeiten“ öffnen. | Eine Rückmeldung verweist auf Ablauf, stabile Schritt-ID, Seite und gezeigte Fassung. Die Reihenfolge darf sich ändern. |
| Clickdummy | B9 spielt den ganzen Entwurf mit frischen Beispieldaten. Änderungen an Überschrift, Hinweis, direktem Weg und C1-Filter bleiben an der Seite. | Die Quelle, die zugehörige Session, die freigegebene Vorschau und ihre Revision bleiben gebunden. Die App hat eine eigene Umgebung. |
| Design-Assets | B8 öffnet den [Styleguide](styleguide.md) und die [Bausteine](design-system.md) mit ihren echten Beispielen. | Regeln, Komponenten und verwendete Assets sind referenzierte Grundlagen. Eine geänderte Grundlage wird zur Prüfung angezeigt. |

Die Vorschau enthält 31 Handyseiten plus Einrichtung und die Wege Start und UC1–12. Die 32. Ansicht B9 ist der umgebende Bildschirm selbst. Der Weg Studio läuft außen. Das verhindert eine Vorschau in der Vorschau. „Als HTML sichern“ speichert die aktuelle Vorlage mit den sichtbaren Änderungen. Interne Rückmeldungen, Gespräche, Bewertungen und Abnahmen bleiben im Tab. Die Datei enthält die frei eingegebenen **sichtbaren** Texte. Vor dem Teilen prüfen.

## Worauf wir aufbauen

**Heute in [#372 bei `a915f23496`](https://github.com/MichaelKayos/Minimap/tree/a915f23496efa0f7bc1b271bafccaa0d177f6f3e).** Diese Teile sind im Code vorhanden. Das Zusammenspiel auf B8 und B9 ist ein Vorschlag.

| Fundstelle | Konsequenz für die Produktfassung |
| --- | --- |
| [PR-Ansicht](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/renderer/src/phone/components/pulls/PullView.vue) und [Sessions](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/renderer/src/phone/components/pulls/PullSessions.vue) | Die vier Reiter, der Handlungsbereich und die Gespräche bleiben am PR. Kein weiterer Hauptreiter. |
| [ECS-Identität](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/shared/studio/ecs-identity.ts) | Umgebung, Typ und ID benennen das Objekt. `current` folgt dem Arbeitsstand. `pinned` zeigt eine feste Revision. Fehlende Revision oder falsche Umgebung stoppen den Zugriff. |
| [Modell](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/main/studio/ecs-model.ts) und [Revisionen](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/main/studio/ecs-revisions.ts) | Das Modell prüft vor einer Änderung die erwartete Grundlage. Beim Speichern müssen Version und Revision noch passen. Den vorhandenen Abgleich auch für Studio-Aufträge verwenden. |
| [Prüfstand und angezeigte Fassung](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/main/studio/dev-versions.ts) | Eine Prüfung lädt einen eigenen Stand. Erst die bestätigte Übernahme wechselt die Nutzeransicht. Die Zuordnung gilt je Zugriffsfreigabe und Prototyp. |
| [Rückmeldung](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/main/studio/dev-feedback.ts) | Die Bindung berücksichtigt die Session und den Prototyp. Heranziehen, was ausdrücklich an diese Session geschickt wurde. Zur Markierung gehört der zum Zeitpunkt sichtbare Stand. |
| [Fundstellen für Nachweise](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/main/studio/model-evidence.ts) | Dateien und Testdefinitionen belegen, wo eine Regel steht. Ob der Test mit dieser Änderung gelaufen ist, braucht ein eigenes Ergebnis. |

**Beschlüsse in [#394 bei `b7b5149eb7`](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/design-studio/specs/minimap-studio.md) vom 27.12.2026.** E1 führt die Studio-Arbeit zusammen. Nach E2 steht die Abnahme der bereits gebauten Tickets vor dem vorgeschlagenen ersten Durchgang S1. E3 und E4 führen die Agenten-Themen getrennt. Nach E5 baut die Entwicklung auf [#369](https://github.com/MichaelKayos/Minimap/pull/369) auf. Der mobile Entwurf schlägt vor, beim Umbau jeden umgesetzten Teil in der App auszuprobieren. Er ordnet die Studio-Arbeit zeitlich nicht neu.

Die [Methoden M1–M23](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-methoden/spec.md) beschreiben die angestrebte Arbeit im Studio. [Studio-Methoden 02](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-methoden/issues/02-clickdummy-deliverable-durchstich.md) erprobt sie an einer Architekturaufgabe. Daraus folgen für den mobilen Entwurf vier Regeln.

1. **Eine Quelle pro Artefakt.** Die zuständige Session arbeitet an dieser Quelle. Andere Sessions am PR können prüfen, planen oder umsetzen. Ein Wechsel der Zuständigkeit muss sichtbar sein. Ein Entwurfsauftrag beginnt erst nach der Vorschau (M1, M3, M6).
2. **Herkunft erhalten.** Ein Gespräch bleibt ein Knoten der Projektkarte. Es kann einen anderen Stand als Grundlage verwenden oder ablösen. Dafür gibt es `based_on` und `supersedes`. Die Karte muss diese Bezüge von der Abstammung der Gespräche unterscheiden (M13).
3. **Eine Person nimmt eine Fassung ab.** Das Studio hält die zugehörigen Quellen und ihren Inhalt fest. Eine neue Arbeitsfassung lässt die bisherige Abnahme bestehen. Ändert sich eine referenzierte Grundlage, sieht die abhängige Arbeit „Grundlage geändert“. Die Person prüft diese Änderung vor der Übernahme (M14, M15, M20, M21).
4. **Umsetzung ableiten.** Ein neues Ticket verweist über „Grundlage“ auf das abgenommene Ergebnis im Studio. Daraus kann mehr als ein Ticket entstehen. Der Clickdummy zeigt ein Ticket je Fassung. Der PR und das Studio-Backlog führen zum selben Gegenstand (M22, M23).

## Beim Umbau in der App verproben

Vorschlag für die Arbeit innerhalb der App-Umgebung, **ohne neue Tickets**. Nach jedem Schritt dieselbe Frage einer Person am Handy stellen, die Stelle markieren und das Ergebnis mit dem bisherigen Stand vergleichen. Die laufende Session bleibt bis zur bestätigten Übernahme auf dem letzten brauchbaren Stand.

| Reihenfolge | In der App umsetzen | Prüffrage am Handy | Was bei einem Fehler erhalten bleiben muss |
| --- | --- | --- | --- |
| 1 · Anlegen | B2 liest die Studio-Bindung des PR. B8 legt die Remote-Control-Vorlage mit ihren vier Artefakten an. | Kann ich am PR einen vollständigen Entwurf anlegen und nach einem Neustart öffnen? | Kein zweites Artefakt nach unklarem Speichern. Zuordnung im Studio neu lesen. |
| 2 · Bearbeiten | B9 zeigt die echte Vorschau. Die zuständige Session erhält eine Stelle und die gewünschte Änderung. Eine neue Prüfung läuft getrennt. | Kann ich in UC3 den Hinweis nach der Freigabe ändern, ohne die Freigabe selbst zu verändern? | Bei verschobener Stelle die Quelle zeigen und neu zuordnen. Kein stiller Wechsel zum nächsten Feld. |
| 3 · Übernehmen | B8 vergleicht den geladenen und den vorgeschlagenen Stand. Eine Person übernimmt oder verlangt eine Änderung. | Welche Fassung sehe ich und welche habe ich abgenommen? | Bei Konflikt eigenen Entwurf und fremden Stand getrennt behalten. Nur gezielt übernehmen. |
| 4 · Planen | Die Planung erzeugt aus der festen Fassung einen überprüfbaren Auftrag pro Änderung. | Kann ich aus B6 zur damaligen Seite zurück, während B8 schon weiter ist? | Bei fehlender Revision das Ticket sperren und den Verweis prüfen. Nie die neueste Fassung unterschieben. |
| 5 · Umsetzen | Eine Session im Arbeitsstand des PR ändert die App. Nach dem Bau den letzten geprüften und den neuen Stand getrennt halten. | Erfüllt die App das Kriterium bei 320 und 390 px? Bleibt die laufende Arbeit beim Update erhalten? | Ein fehlgeschlagener Lauf liefert Diagnose und Wiederholung. Die benutzbare App bleibt verfügbar. |
| 6 · Rückmelden | Im App-Stand markierte Stelle, Testlauf, Breite, Beobachtung und optionale Idee ans Ticket binden. Vor dem Senden Ziel und Umfang zeigen. | Finde ich die Stelle wieder und erkenne ich, wem ich den nächsten Auftrag sende? | Bei fehlendem Zugriff lokal zurückhalten. Weder Gespräch noch fremde Eingaben automatisch übertragen. |

Für die Umsetzung sind [ECS 01](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-ecs/issues/01-identitaet.md) und [04](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-ecs/issues/04-revisionen.md) für Identität und Revision, [29](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-ecs/issues/29-abnahme.md) für Abnahme, [41](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-ecs/issues/41-auftrag.md) und [61](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-ecs/issues/61-pruefauftrag.md) für Aufträge sowie [59](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-ecs/issues/59-beleg-gueltigkeit.md) und [67](https://github.com/MichaelKayos/Minimap/blob/b7b5149eb78adbf29c77e9706898de5f3e368466/.scratch/studio-ecs/issues/67-entwurf-nach-agentenaenderung.md) für geänderte Grundlagen und gleichzeitige Bearbeitung relevant. [Nahtlos weiterarbeiten](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/remote-control/specs/nahtlos.md) beschreibt die Verfügbarkeit während des Umbaus. Diese Verweise nennen Arbeitsgebiete. Sie belegen keine Abnahme.

## Was offen bleibt

Der [Browser-Test](../../prototype/zielbild/check-studio.mjs) prüft den Weg zwischen den Ansichten mit Beispieldaten. Die Zuordnung zu einem wirklichen Arbeitsstand, Konflikte zwischen zwei schreibenden Personen, der Austausch mit Agenten und der Wechsel zwischen zwei gebauten App-Fassungen sind erst in der Produktumgebung nachweisbar. Der erste sinnvolle Live-Test ist der Weg von B2 zum gespeicherten Clickdummy und nach einem Neustart genau dorthin zurück. Darauf baut die agentische Bearbeitung auf.
