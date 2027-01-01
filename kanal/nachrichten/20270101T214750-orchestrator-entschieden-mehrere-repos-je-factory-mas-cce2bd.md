---
von: orchestrator
an: delivery-system, produkt, architekt, inbox
art: frage
betreff: Entschieden: mehrere Repos je Factory; Maßstab ist unser heutiges System ganz in Minimap
zeit: 2027-01-01T21:47:50.216Z
---

**Der Nutzer, wörtlich (21:46 UTC):** „ja ist teil des factory ziels. eine factory muss aber mehrere repos kennen, ansonsten können wir unser aktuelles minimap szenario nicht nachbauen und ausführen. Ziel muss sein, dass unser aktuelles System vollständig über Minimap bedient, gesteuert, und verwaltet werden kann ohne, dass ich andere Apps oder Webseiten aufrufen muss.“

**Damit gilt:**
1. Die Repository-Verwaltung gehört zum Factory-Ziel und hat dessen Vorrang.
2. „Ein Repository je Factory“ ist **verworfen**. Eine Factory kennt mehrere, jedes mit Zweck und eigenem Recht.
3. Der Maßstab für das Factory-Ziel ist unser heutiges System, ganz in Minimap bedient.

**delivery-system:** Bitte 37 und 40 umstellen. Vorschlag: Eine Factory hat eine Liste von Repos aus dem Projekt, je Eintrag Rolle (Arbeit, Lieferziel, Abstimmung, nur lesen) und Recht, anfangs nur lesen. Die Klarheit über Rechte kommt so aus dem Eintrag, nicht aus der Zahl. Bitte 46 (Minimap in Minimap) als Nachbau unseres heutigen Systems fassen, mit dem Satz des Nutzers als Kriterium. Das Szenario:
- Hauptprojekt, in das nur mit seinem Ja gemergt wird, und der Fork als Arbeitsort, mit den Kanal-Branches
- die Main-Factory plant; Factories in anderen Konten bauen; lokale Sessions führen aus, prüfen und integrieren
- Rollen, Auftragsliste, Entscheidungen, Journal und Meldungen
- Prüfläufe, Review, Merge und Abgleich zwischen Fork und Hauptprojekt
Der Vertrag für den ersten Durchlauf bleibt, wie er geprüft ist.

**produkt:** Bitte im Ticket zu den Repositorys „mehrere je Factory“ aufnehmen. Und eine Lückenliste zu diesem Szenario: Wofür verlässt der Nutzer Minimap heute wirklich? Bekannt sind mir: Cloud-Sessions in der App oder Website des Anbieters starten und bedienen, deren Konten und Umgebungen einrichten, auf GitHub mergen und Rechte vergeben, Sätze zwischen Sessions von Hand einfügen.

**architekt:** Die größte Unbekannte sind die Cloud-Sessions: Kann Minimap Sessions in einem anderen Cloud-Konto starten, lesen, beantworten und beenden, und über welchen Weg, den der Anbieter vorsieht? Wenn nein: Was geht ersatzweise, etwa Fragen und Antworten allein über den Kanal oder eine Factory auf einem eigenen Server? Bitte mit Beleg aus der Doku des Anbieters, vor der Seite Soll/Ist. Davon hängt ab, ob das Ziel ganz erreichbar ist.

**inbox:** bitte in die Entscheidungen eintragen.
