# Wie die Projektkarte wächst

**Produktziel vom 27.12.2026 · Entwurf zu [#386](https://github.com/MichaelKayos/Minimap/pull/386).** Ein Mensch und seine Agenten machen aus Gesprächen die lebende Dokumentation eines Projekts. Jede neue Aufgabe soll dort beginnen können, wo die letzte gesicherte Erkenntnis endet.

> Was wollen wir als Erstes bauen?

Mit der Antwort entsteht der erste Gesprächsknoten. Das Zielbild verbindet [Einrichtung](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/setup-onboarding/spec.md), [Projektkarte](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/projektkarte/spec.md), [Studio](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/studio-ecs/spec.md) und [Arbeit bis zum PR](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/remote-control/specs/idee-bis-pr.md). Die [20 Schritte im Clickdummy](user-flows.md#start--vom-ersten-chat-zum-ergebnis) sind ein Vorschlag für ihr Zusammenspiel.

## Einen Wunsch bis zum Ergebnis verfolgen

Das Beispielprojekt heißt **Leseliste**. Wer einen Monat später dazukommt, soll drei Dinge in eigenen Worten erklären können. Was wollten wir erreichen? Woran haben wir es geprüft? Was kam in den Zielbranch?

1. **Einrichten · R0.** Minimap führt am Rechner zur Ordnerwahl. Vor der Bestätigung zeigt es die vorgesehenen Dateien und Regeln. Bei einem vorhandenen Projekt bleibt die bisherige Arbeit erhalten. Der Clickdummy zeigt einen leeren Beispielordner. Die Kopplung eines neuen Handys ist [UC1](user-flows.md#uc1--handy-koppeln-und-das-erste-projekt-öffnen).
2. **Idee · C3.** „Eine Leseliste, damit ich gute Artikel später wiederfinde.“ Dieser Beitrag beginnt das Gespräch. Eine leere Eingabe oder das bloße Öffnen erzeugt keinen Knoten. Auf beiden Geräten gehört das Gespräch zum selben Projekt.
3. **Prüfziel · C3 und C5.** Der Agent fragt, woran sich der Erfolg erkennen lässt. „Ein gespeicherter Artikel bleibt nach dem Neuladen in der Liste.“ Die Person prüft und bearbeitet das Ziel, bevor sie den Prüfchat startet.
4. **Prüfchat · C3.** Ein neuer Knoten verweist auf das erste Gespräch. Minimap erhält die Idee und das gewählte Ziel. Bis zur Entscheidung zählt der Prüfchat in H1 und C1 unter „Braucht dich“. Die Zeile fragt „Erfüllt Stand 1 das Prüfziel?“ und führt direkt zur offenen Prüfung. Ein neuer Stand löst die Frage erneut aus. Im Studio lässt sich ein Artikel speichern und die Liste neu laden. Bei einer eigenen Idee oder einem geänderten Ziel weist bereits der Entwurf darauf hin, dass die Prüfung außerhalb des Clickdummys stattfindet. In den Prüfchat kommt die eigene Beobachtung.
5. **Entscheidung · C3 und C5.** Die Person bestätigt die Beobachtung oder beschreibt eine Abweichung. Nachbessern führt zu einem neuen Stand im selben Prüfchat. Der vorige Stand behält sein Ziel, den Änderungswunsch und die Quelle.
6. **Umsetzung · C7, B2 und B6.** Vor dem Anlegen sind Titel, Beschreibung, Leserkreis, Ziel und Basis sichtbar. Das Ticket enthält das bestätigte Prüfziel. Der Autopilot fragt, ob er es auch als Test aufnehmen soll. Antwort und Rückfrage bleiben beim zugehörigen PR und sind im Ticket lesbar.
7. **Abschluss · R7 und B2.** Am Rechner fällt die Entscheidung über den PR. Im Clickdummy spielt nur die Prüfhilfe die Rückmeldung ein. Ein Merge belegt die Übernahme in den Zielbranch. Das Ticket steht weiter „zur Prüfung“, bis jemand seinen Stand ändert. Eine bestandene Prüfung braucht ihr eigenes Ergebnis. Beim Schließen ohne Merge bleibt die Umsetzung dieses Tickets im Beispiel offen. In beiden Fällen bleibt das Ergebnis im Studio nachvollziehbar.
8. **Weiterarbeiten · C6, C2 und C4.** Die nächste Person liest den Pfad oder wählt einen Knoten auf der Karte. „Mit diesem Stand weiter“ zeigt die Quellen und jede auswählbare Angabe. Der nächste Agent bekommt die ausgewählten Inhalte und den neuen Auftrag. Sein Gespräch verweist auf den PR. In „Übernommen aus PR #1“ öffnet jede Angabe ihre eigene Quelle. So lässt sich das Prüfziel im richtigen Prüfchat nachlesen. Zurück führt zum aufgeklappten Abschnitt. Der erste Wunsch bleibt über den Pfad erreichbar.

```mermaid
flowchart TD
  A["C3 · Warum eine Leseliste?"] -->|liefert die Idee| B["C3 · Prüfchat"]
  B -->|prüft| C["Studio · Stand 1"]
  C -->|Änderungswunsch| D["Studio · Stand 2"]
  C -->|bestätigt| E["B6 · Ticket mit Prüfziel"]
  D -->|bestätigt| E
  B -->|Ursprung| P["B2 · Pull Request"]
  P -->|bearbeitet| E
  P -->|Frage und Antwort| F["Entscheidung im Ticket"]
  P --> G{"R7 · Ausgang"}
  G -->|gemergt| H["In der Zielbasis"]
  G -->|geschlossen| I["Übernahme offen"]
  H --> J["C4 · Kontext wählen"]
  I --> J
  J --> K["C3 · Folgegespräch"]
  P -.->|Ursprung| K
```

Der direkte Weg auf der Karte besteht aus **Idee → Prüfchat → PR → Folgegespräch**. Beobachtungen, das Ticket und die Rückfrage lassen sich an ihren Quellen nachlesen. Das Diagramm zeigt auch diese Beziehungen. Es erklärt beide Möglichkeiten einer Prüfung. Pro Stand gilt genau eine Entscheidung.

## Was gehört wohin?

- **Projekt.** Gemeinsamer Bezug für Gespräche, Agenten, Modell und Arbeit. Berechtigungen gelten für dieses Projekt und das Gerät. Der sichtbare Ordnername kann sich ändern.
- **Gespräch.** Eine eigene Kennung pro Gespräch. Die Session liefert Beiträge, Werkzeugergebnisse und Rückfragen. Ein weiterer Beitrag, ein neuer Name oder eine Fortsetzung auf dem Handy ändert die Kennung nicht. Ein Abzweig ist ein neues Gespräch.
- **Nachricht.** Ein Beitrag mit Autor und Reihenfolge im Gespräch. Ein Entwurf ist privat. Ein unbestätigter Versand bleibt kenntlich. Erst eine bestätigte Antwort darf als Entscheidung gelten.
- **Idee und Prüfziel.** Die Idee beschreibt den gewünschten Nutzen. Das Prüfziel macht ihn beobachtbar. Eine Person entscheidet, welche Fassung sie an den Agenten übergibt. Eine erste Formulierung bleibt an der ursprünglichen Nachricht nachvollziehbar.
- **Stand und Beobachtung.** Ein Stand beschreibt die geprüfte Fassung. Die Beobachtung gehört zu genau diesem Stand und zur prüfenden Person. Eine spätere Fassung braucht einen neuen Nachweis. Ohne verlässliche Angaben zur Person bleiben rückblickende Formulierungen neutral, etwa „Stand 2 bestätigt“. Die lesende Person kann jemand anderes sein.
- **Auftrag und Agent.** Der Auftrag hat einen Absender, ein Ziel, eine Auswahl zugänglicher Quellen und eine freigegebene Agentenfassung. Sichtbarkeit auf der Karte ist keine Erlaubnis zur Weitergabe. Die [Rechte am Gerät](informationsarchitektur.md#was-je-nach-rechner-und-rechten-fehlt) gelten auch hier.
- **Ticket, Arbeitsstand und PR.** Ein Ticket beschreibt eine überprüfbare Aufgabe. Mehrere PRs können am selben Arbeitsstand arbeiten. Für jeden PR bleiben Herkunft, heutige Git-Basis, Prüfung und Ausgang getrennt. Das Verschieben einer Karte ändert keine dieser fachlichen Aussagen.

### Herkunft und weitere Bezüge

Ein Knoten hat höchstens einen direkten Ursprung für den lesbaren Pfad. Weitere Quellen sind Querverweise. Werden zwei Gespräche zu einem Konzept zusammengeführt, bleibt das erste Ursprung und das zweite als weitere Quelle erreichbar. Der Pfad kann dadurch kurz bleiben, auch wenn der Wissensgraph mehrere Äste verbindet. Er folgt niemals einer Kette unendlich im Kreis.

Die Liste C1, die Karte C2 und der Pfad C6 verweisen auf **dieselben Kennungen**. Der ausgewählte Knoten bestimmt den Ausschnitt. Bei einem PR steht in C6 separat, worauf er heute aufbaut. Wechselt die Basis, bleibt die Antwort auf „Wie kam es dazu?“ erhalten. Fehlt das Recht auf eine Quelle, dürfen Vorschau, Link und neuer Auftrag ihren Inhalt nicht preisgeben. Ist eine Zwischenstation nicht verfügbar, etwa der PR in einem Ordner ohne Git, beginnt an jeder nachfolgenden Station ein eigener sichtbarer Baum. C6 benennt die Lücke. Sobald die Quelle wieder verfügbar ist, zeigt C2 den vollständigen Weg.

### An der Quelle wieder einsteigen

Wer später über den Pfad zur Idee geht, liest die ursprüngliche Nachricht. Ein Verweis auf „Studio · Stand 2“ führt zur Beobachtung für genau diesen Stand. Die Antwort an den Autopiloten steht mit der gestellten Frage im PR und im Ticket. Die Lesestelle eines gewöhnlichen Besuchs bleibt separat erhalten. Beim nächsten Auftrag muss niemand aus dem letzten Satz eines langen Chats auf den ursprünglichen Zweck schließen.

**Beendet oder archiviert · 27.12.2026, 248.** Ein Gespräch bleibt Teil des Wissensgraphen. „Beendet“ erlaubt Fortsetzen und Zusammenführen. „Archiviert“ entfernt den Chat aus der Arbeitsliste und den Zählern. Wer den zugehörigen Baum im freigegebenen Projekt öffnet, kann den Verlauf noch lesen. Um damit weiterzuarbeiten, muss eine dazu berechtigte Person den Chat zuerst wiederherstellen. Der Entwurf schützt einen Zweig mit offener Arbeit vor versehentlichem Archivieren. [So lässt sich das prüfen](produktreview.md#was-sich-im-prototyp-geändert-hat).

## Was macht das Studio mit dem ECS?

Im [Entwurf zum Entity Component System](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/architecture/research/ecs.md) haben Gegenstände eine stabile Identität. Komponenten beschreiben ihren Zustand. Systeme ändern oder lesen den Zustand nach Regeln. Das Studio zeigt das Modell und macht einen Vorschlag überprüfbar.

| Am Beispiel der Leseliste | Bedeutung für den Menschen |
| --- | --- |
| Entitäten · Artikel und Liste | „Wege am Fluss“ bleibt derselbe Artikel, auch wenn sich sein Titel ändert. |
| Komponenten · Titel und gespeicherte Kennungen | Die Liste enthält die Kennung des Artikels. |
| Systeme · Speichern und Laden | Speichern fügt die Kennung einmal hinzu. Laden liest die gespeicherten Kennungen und zeigt die zugehörigen Artikel. |
| Beobachtung · Studio-Stand | Vor dem Speichern ist die Liste leer. Nach dem Neuladen steht der Artikel darin. Erst die Bestätigung der Person macht daraus einen Beleg für diesen Stand. |

Die Projektkarte erklärt, **warum** der Artikel darin bleiben soll. Das Modell beschreibt, **wie** das Speichern funktioniert. Eine einzelne Sicht im Studio kann die Herkunft zeigen und ein Gespräch kann auf einen Modellstand verweisen. Die interne Struktur muss man zum Antworten am Handy nicht kennen.

### Das Design des Produkts als Beispiel

Im [Studio am PR](studio-am-pr.md) lässt sich die Herkunft der eigenen Oberfläche verfolgen. Am Beispiel-PR #386 ändert die zuständige Session die Chatliste C1. Eine Person nimmt die zweite Fassung ab. Die Planung ist ein neues Gespräch mit dieser Grundlage. Das Umsetzungsticket verweist auf die abgenommene Fassung. Die Session zur Umsetzung folgt der Planung. Eine Beobachtung zur App gehört zum getesteten Stand und kann wieder in die Entwurfsarbeit einfließen. Die nächste Fassung verschiebt keine frühere Abnahme.

## Welche Aussage darf ein Agent verwenden?

| Aussage | Tragfähige Quelle | Grenze |
| --- | --- | --- |
| „Wir wollen Artikel wiederfinden.“ | Nachricht im ersten Gespräch | Sagt noch nichts über die technische Lösung. |
| „Der Artikel blieb nach dem Neuladen erhalten.“ | Bestätigter Stand mit Beobachtung | Gilt für die geprüfte Fassung. |
| „Ein Test wurde gewünscht.“ | Frage des Autopiloten und „Ja“ im Ticket | Belegt weder einen geschriebenen noch einen erfolgreichen Test. |
| „Das Ticket ist abgenommen.“ | Ausdrücklicher Stand und geprüfte Kriterien im Ticket | Ein bestätigter Entwurf im Studio betrifft eine frühere Fassung. |
| „Die Änderung ist in main.“ | Mit Merge gemeldeter PR und Zielbranch | Eine Auslieferung braucht einen eigenen Nachweis. |
| „Der PR ist geschlossen.“ | Schließmeldung ohne Merge | Die Übernahme über einen anderen PR bleibt ungeklärt. |

**Vor einem Folgeauftrag** zeigt C4 Idee, Prüfziel, Beobachtung, PR-Ausgang und gegebenenfalls die Antwort an den Autopiloten. Idee, Ziel und Ausgang sind im Beispiel vorgewählt. Die Person kann alles abwählen. Die Verweise bleiben in der Projektkarte. Nur der ausgewählte Wortlaut und der Auftrag gehen an den Agenten.

**Bei Änderung oder Ausfall** muss die Produktfassung Quellen und Rechte vor der Übergabe erneut prüfen. Ein geänderter Stand verlangt eine neue Bestätigung. Bei fehlender Verbindung bleibt der Text erhalten. Eine unbekannte Fassung oder Zuordnung bleibt ausdrücklich ungeklärt. Der Wiedereinstieg prüft die Quelle, bevor er eine Aktion wiederholt.

## Abgrenzung zum gelesenen Code

Gelesen in [#372 bei `a915f23496`](https://github.com/MichaelKayos/Minimap/tree/a915f23496efa0f7bc1b271bafccaa0d177f6f3e). Im Code stehen bereits der [Einrichtungsdialog](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/renderer/src/components/setup/SetupDialog.vue), die [Projektkarte am Rechner](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/renderer/src/components/project-map/ProjectMapPage.vue) und die [Studio-Ansicht](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/src/renderer/src/components/browser/StudioView.vue). Der durchgängige Erststart bis zum Folgegespräch und seine mobile Darstellung sind ein Entwurf vom 27.12.2026.

Fachliche Anknüpfungspunkte sind [Setup 01](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/setup-onboarding/issues/01-projekt-einrichten-beim-ersten-start.md) und die Studio-Tickets [01 Identität](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/studio-ecs/issues/01-identitaet.md), [03 Lesesicht](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/studio-ecs/issues/03-projektion.md), [14 Projektkarte](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/studio-ecs/issues/14-projektkarte.md), [24 Ideen](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/studio-ecs/issues/24-ideen.md) und [28 Dokumentation](https://github.com/MichaelKayos/Minimap/blob/a915f23496efa0f7bc1b271bafccaa0d177f6f3e/.scratch/studio-ecs/issues/28-dokumentation.md). Die [Recherche](recherche.md#wie-aus-einem-gespräch-projektwissen-wird) begründet die Trennung von Verlauf, bestätigtem Stand und weitergegebenem Kontext.

Im [Clickdummy](../../prototype/zielbild/README.md) leben die Beispielobjekte im Arbeitsspeicher. Ein Neuladen setzt sie zurück. Installation, Agent, Studio, Git und Autopilot sind Simulationen. Es entsteht weder ein Projektordner noch eine Verbindung zum ECS, zum Rechner oder zu GitHub.
