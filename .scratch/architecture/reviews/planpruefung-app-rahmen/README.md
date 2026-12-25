# Planprüfung „App-Rahmen als reine Hülle“ (oberflaechen-architektur/15)

Geprüft: `cb93f93a13ae558fa1bb66c23389668cbaf2995e`, 25. Dezember 2026. Vier Sichten, je ein Prüfer und ein Gegenprüfer: [problem](problem.md), [anforderungen](anforderungen.md), [qualitaet](qualitaet.md), [sonderfragen](sonderfragen.md). Das sind Empfehlungen; über G2, G3 und G5 urteilt der Nutzer.

**Ergebnis: ein P0, dazu P1 in 16 Themen.** Meine Empfehlung: G3 und G5 erst nach der Antwort auf den P0 und den Nachträgen zu den P1; G2 nach P-1, P-3 und P-4. M1 des Rahmens ist davon nicht berührt, gesperrt sind die Tickets ab Stufe 1.

## P0: Frage an den Nutzer (F1, P-5)

A21 verbietet, eine bestehende `expect(`-Zeile zu entfernen oder zu ändern. Zwei andere Muss-Anforderungen erzwingen genau das:
- A10 und Ticket 29: Ein unbekannter gemerkter Bereich bleibt erhalten. `tests/unit/shared/settings.test.ts:246` erwartet, dass er wegfällt.
- A15 und Ticket 48: `EnvironmentTerminals.vue` und `use-terminal-slots` entfallen. Ihre Tests prüfen genau diese Bausteine.

**Frage:** Darf eine bestehende Erwartung fallen oder sich ändern, wenn eine Anforderung genau dieses Verhalten oder diesen Baustein ausdrücklich ändert?
**Empfehlung:** Ja, als geschlossene Liste in A21, Datei für Datei benannt. Zu jeder entfernten Erwartung steht im Ticket der neue Test, der dasselbe Verhalten prüft. Alles andere bleibt verboten.

## P1, nach Thema

| Thema | Befunde | Vorschlag kurz |
| --- | --- | --- |
| Rückfrage bei Ungespeichertem gilt nur für gezeichnete Tabs | F3, Q2, V4 | `leave` und `unsaved` neben `describe` legen, Ziel des Wechsels mitgeben, alle Wege zum Schließen nennen |
| Was gemerkt wird und unter welchem Namen | F4, Q6 | Ohne `stored` nicht gemerkt, Name eindeutig, Ticket 36 berichtigen |
| Gemerkte Inhalte, die es heute anders oder nicht mehr gibt | Q3 | `resolve` im Vertrag |
| Nutzer-Erweiterungen könnten `views` und `replaces` anmelden | Q1 | bis zum eigenen Plan mit `invalid-manifest` ablehnen |
| Beiträge heutiger Nutzer-Erweiterungen im neuen Register | Q7 | Ableitung und eindeutige Typ-IDs festlegen |
| Probe der Ergebniszeile misst zu wenig | P-1, P-3, F7 | #79 als Fall aufnehmen, Korrekturen vor der Probe nennen, Pfadliste vollständig |
| Ein Zuhause je Inhalt | F2 | Ticket 23 an den Entwurf angleichen |
| Schmale API für Rahmen-Stores | F5, V3 | je Store den erlaubten Weg, auch für Beiträge ohne Ansicht |
| Ausfallgründe unvollständig | F6 | zwei Gründe ergänzen; **ändert Entscheidung 15, braucht das Ja des Nutzers** |
| `boardEditor` aus #79 ohne Ziel | V1 | Zeile in der Zieltabelle, Ticket 62 |
| Stapel des Fensters sagt nicht, ob er etwas zeigt | V2 | `state` wie bei `windowParts` |
| Kopf der linken Leiste | V5 | `head` teilt den Zustand über den Store des Bereichs |
| Rechte Leiste des Studios | V6 | `occupied` und `nested` festlegen |
| ADR 0060: Satz zum Versuch zu weit | P-4 | auf das Belegte kürzen |
| Entscheidung 93 nicht nachgeführt | F8, W4 | ADR, Architektur, Glossar |
| Entscheidungen 80 und 91 gegen Ticket 62 | W1 | Streichung von Ticket 21 nach 62 verschieben |

Q1 meldete der Prüfer als P0. Der Gegenprüfer stufte es auf P1 herab, weil die Grenze im Plan steht und nur das Kriterium fehlt.
Alle P2 stehen in den vier Dateien. Es liefen kein Test und kein Build; geprüft wurden Plan, Tickets, ADR und die genannten Stellen im Code.
