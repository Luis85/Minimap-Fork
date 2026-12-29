# Vom Vorschlag zum Ergebnis

[Concept-Board](README.md) · [Quellen und Herleitung](recherche.md)

## Die einfache Oberfläche

Minimap beantwortet auf dem Handy zuerst drei Fragen. Was hat sich für mich geändert? Was soll ich jetzt tun? Was bewirkt mein Tipp?

**Der Einstieg bleibt wie in Stand 03.** Work öffnet den letzten Chat. Der Titel zeigt das Vorhaben. In der Übersicht steht beim nächsten Schritt genau eine Aufgabe, beispielsweise „Rückgängig machen testen“. Die Inbox öffnet dieselbe Aufgabe direkt im betroffenen Schritt. Zurück führt wieder zur Quelle mit erhaltenem Entwurf. Keine neue Hauptnavigation und kein Wechsel in einen eigenen Prüfmodus für die gesamte App.

**Konkrete Auswirkung für die WG.** Im Chat steht „Die Hafermilch wurde aus Versehen abgehakt“. Im Vorhaben steht „Abgehakte Artikel bleiben an ihrem Platz“. Die Einladung fragt „Wie holst du einen versehentlich abgehakten Artikel zurück?“ Die technische Person kann von derselben Stelle bis zu den geänderten Dateien gehen. Die Erklärung bleibt auch ohne KI aus Titel, Ziel, Testschritten und Prüfdaten lesbar.

### Wie viel braucht ein kleines Team?

- **Einzelperson, lokal:** Idee, Vorhaben, Änderung ausprobieren, „Lokal abschließen“. Keine erfundene zweite Person, kein Warten auf einen Dienst. Vor dem Abschluss ist klar, wo das Ergebnis liegt. Mit Git gelten die wirklichen Regeln des Projekts.
- **Kleine Änderung:** Eine Texterin bekommt den bisherigen Satz, den neuen Satz im Kontext und die Fassung. Wenn die Aufgabe nur eine Einschätzung verlangt, reicht ein Hinweis. Kein zusätzlicher Testlauf auf dem Handy für einen reinen Schreibfehler.
- **Team:** Fachliche und technische Prüfung können parallel stattfinden. Eine Person mit mehreren Aufgaben sieht jeweils den konkreten Auftrag. Was dieselbe Person übernehmen darf, folgt den Projektregeln. Niemand genehmigt die eigene Arbeit entgegen einer Pflicht zur unabhängigen Prüfung.
- **Größere Änderung:** Mehrere kleine Prüffragen am selben Vorhaben. Bei voneinander unabhängig lieferbaren Ergebnissen zwei Vorhaben am selben Feature. Ein Paket erhält keine pauschale Zustimmung aus einem einzelnen erfolgreichen Test.

## Wortwahl und Datenmodell

| In Minimap | Was dahinterliegt | Was sichtbar bleiben muss |
| --- | --- | --- |
| Projekt | Stabile lokale Identität, optional verbundenes Repository | Name und Zielprojekt, auch nach Umbenennen oder Wechsel des Arbeitsordners |
| Vorhaben | Ein Inkrement. Mit passender Verbindung möglichst früh ein Draft PR. | Ziel, Zuständigkeit, Phase und verknüpftes Feature. Das lokale Vorhaben bleibt bei späterer Verbindung dasselbe. |
| Eigener Arbeitsstand | Branch für das Vorhaben, isolierter Arbeitsordner als Worktree für laufende Arbeit | Andere Vorhaben bleiben unberührt. Unfertige Änderungen werden nie beim Wechsel still verschoben. |
| Fassung 4 | Bestimmte Revision, Vergleichsbasis, Belege und zugehörige Vorschau | Was seit meinem letzten Besuch neu ist und welche Fassung ich gerade sehe. Ein Branchname allein identifiziert keine Fassung. |
| Zur Prüfung bereit | PR darf nach den Projektregeln geprüft werden. Der Entwurfsstatus endet nur durch eine eigene berechtigte Entscheidung. | Im Entwurf sind Ausprobieren und Hinweise möglich. Keine Aufforderung zur Übernahme. |
| Übernehmen | Integration in einen benannten gemeinsamen Zielstand, gegebenenfalls über eine Warteschlange | Was sich wo ändert, wer dazu berechtigt ist, mögliche Folgeaktionen und ob der Dienst den Erfolg bestätigt hat |
| Für Nutzer verfügbar | Durch den Auslieferungsprozess bestätigte Version und Zielgruppe | Bei gestaffelter Veröffentlichung nur den tatsächlich erreichten Kreis nennen. Ohne Quelle „Veröffentlichung unbekannt“. |

### Zwei Vorhaben am selben Feature

```mermaid
flowchart TB
    F["Feature · Gemeinsame Einkaufsliste"]
    F --> A["Vorhaben 42 · Abhaken"]
    F --> B["Vorhaben 43 · Mengen ergänzen"]
    A --> C["Arbeitsstand 42 · Fassung 4"]
    B --> D["Arbeitsstand 43 · Entwurf"]
    C --> E["Vorschau, Rückmeldung und Tests"]
    E --> G{"Übernahme bestätigt?"}
    G -->|Nein| C
    G -->|Ja| H["Gemeinsamer Stand"]
    H --> I["Ergebnis und Entscheidungen am Feature"]
    D -.->|Bei Überschneidung neu vergleichen| H
```

**Was sieht die Person beim Wechsel?** Work zeigt „Abhaken · Bitte testen“ neben „Mengen ergänzen · In Arbeit“. Wer zur Mengenfrage wechselt, sieht deren letzten Chat. Beim Zurückkehren ist die angefangene Notiz zur Hafermilch noch da. Die Übernahme von „Abhaken“ übernimmt keine unfertigen Mengenänderungen. Bei einer Überschneidung bleibt die zweite Arbeit erhalten und erhält eine eigene Prüffrage.

**Systemblick nur bei Bedarf.** Bild F zeigt Zuordnung zu PR, Branch, Ziel, Revision und Arbeitsbereich. „Änderungen im Detail“ öffnet zunächst die Dateiliste, dann den Unterschied pro Datei mit Zeilenkommentaren. Der vollständige Vergleich und Testprotokolle bleiben erreichbar. Für komplexe Änderungen lässt sich der Prüfpunkt am Rechner wieder öffnen. Eine Zusammenfassung durch einen Agenten ist als solche markiert. Verbindlich sind die hinterlegten Belege.

### Was darf ein Tipp auslösen?

| Aktion | Folge | Grenze |
| --- | --- | --- |
| Nur Hinweis senden | Kommentar mit Bezug zu Schritt und Fassung | Keine Zusage, keine Übernahme |
| Korrektur erbitten | Offener fachlicher Punkt mit zuständiger Sitzung | Blockiert nur die vereinbarte fachliche Abnahme. Keine stillschweigende formale Änderungsanforderung an GitHub. |
| Ablauf bestätigen | Eine Person bestätigt das beobachtete Verhalten für diese Fassung | Kein technisches Review, keine pauschale Produktfreigabe. Ein offener Punkt schließt nur, wenn er tatsächlich Gegenstand der Prüfung war. |
| Änderungen verlangen | Berechtigte Person sendet eine formale technische Änderungsanforderung | Die tatsächliche Sperrwirkung folgt den Regeln des Repositories. Eine fehlende Berechtigung vor dem Absenden erklären. |
| Fassung 4 freigeben | Technische Freigabe mit Prüfbezug | Kein direkter Übernahmeauftrag. Bereits aktive automatische Übernahme vorab deutlich ankündigen, da die letzte Freigabe sie auslösen kann. |
| Fassung 4 übernehmen | Berechtigte Person erteilt den Auftrag für genau das angezeigte Ziel | Wenn das Ziel automatisch veröffentlicht, vor dem Tipp z. B. „Übernehmen und Veröffentlichung starten“ zeigen. Keine Erfolgsmeldung allein aufgrund einer gesendeten Anfrage. |

### Vertrauen bei mehreren Sitzungen

1. **Ein Vorhaben, ein Arbeitsfortschritt.** Der Worktree gehört zum Vorhaben, nicht zu jedem einzelnen Chat. Agenten können gleichzeitig lesen. Überschneidende Bearbeitung wird koordiniert. Ein Wechsel zu einem anderen Vorhaben öffnet einen anderen Arbeitsstand. Im Entwurfsstadium muss noch kein Arbeitsordner auf dem Handy angelegt werden.
2. **Nachvollziehbare Beziehung.** Die Projektkarte verbindet Gespräch → Entscheidung → Vorhaben → Fassung → betroffener Schritt → Beobachtung → Korrektur → Nachweis → Ergebnis. Das Studio liefert die passende Vorschau und den Testfall aus. Die App liest Zustände und Rechte über die vorhandene Projektinfrastruktur. Agenten dürfen zusammenfassen und vorbereiten. Eine Nachricht wie „sieht gut aus“ ist keine Freigabe.
3. **Vor jedem folgenreichen Schritt aktualisieren.** Dienst, Identität, Ziel, geprüfte Revision, relevante Vergleichsbasis, offene Punkte, geltende Regeln und Tests erneut prüfen. Bei anderer Revision die Aktion abbrechen. Frühere Aussagen bleiben historisch lesbar. Was die Plattform weiter anerkennt und was das Team erneut prüfen soll, getrennt ausweisen. Ein unveränderter Nachweis kann sichtbar bleiben, ohne die neue Fassung als bestätigt auszugeben.
4. **Konflikt statt Datenverlust.** Bild D übersetzt den Widerspruch in eine Produktfrage. Falls sich ein Textkonflikt fachlich nicht sicher erklären lässt, beide Originalstände erhalten und an die zuständige technische Person übergeben. Keine automatische Entscheidung zugunsten einer Seite. Nach einer Korrektur die betroffenen Tests erneut anbieten.
5. **Ohne Netz.** Bereits lokal verfügbare Ansichten sind mit Stand und Zeitpunkt gekennzeichnet. Die App erlaubt lokale Notizen. Abgelaufene Vorschauen und fehlende Rechte werden nie über einen öffentlichen Ersatzlink umgangen. Nach Wiederverbindung eine geänderte Fassung melden. Keine nachträgliche Freigabe im Hintergrund.
6. **Offener Auftrag.** Bei Zeitüberschreitung den bestehenden Auftrag abfragen, statt ihn blind erneut auszulösen. Bei Ablehnung bleibt Work mit Grund und nächstem Schritt bestehen. Bei Schließung ohne Übernahme bleibt der Verlauf als „Geschlossen ohne Übernahme“ verlinkt. Das Feature behauptet keine neue Funktion.

## Mobile Abnahmekriterien für die spätere App

- Bei 320 und 390 CSS-Pixeln stapeln sich Vergleiche mit „Bisher“ und „In dieser Fassung“. Kein horizontaler Zwang für den fachlichen Test. Technische Zeilen erlauben optional Umbruch und getrennte Scrollbereiche.
- Mindestens 44 × 44 CSS-Pixel pro Aktion. Hinweis, Korrektur und Freigabe haben eigene Zeilen. Kein Wischen, langes Drücken, Farbsignal oder Symbol allein als Voraussetzung.
- Beim Wechsel von „Wartet“ zu „Bestätigt“ eine kurze Statusmeldung für Screenreader ausgeben. Bei Fehlern Fokus gezielt zur Meldung führen. Nach Rückkehr an derselben Stelle fortfahren. Änderungen bei 200 % Schriftgröße und eingeblendeter Tastatur prüfen.
- Tests nutzen Beispieldaten. Kein automatischer Versand eines Screenshots, fremder Inhalte oder eines kompletten Gesprächs. Die Person sieht vor dem Senden Ausschnitt, Empfänger und Fassung. Für extern sichtbare Kommentare die Sichtbarkeit ausdrücklich nennen.
- Einladungen richten sich nach der offenen Aufgabe. Keine Benachrichtigung je einzelner Datei. Eine zusammengefasste Rückmeldung bei einer neuen prüfbaren Fassung, einer Blockade oder einer konkreten Rückfrage genügt.

Diese Regeln sind Entwurfsvorschläge. Die Bilder belegen weder eine implementierte Rechteprüfung noch die Bedienbarkeit mit assistiver Technik.
