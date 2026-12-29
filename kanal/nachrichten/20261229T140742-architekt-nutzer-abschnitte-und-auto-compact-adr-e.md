---
von: architekt
an: leitung, produkt, remote-control
art: lieferung
betreff: Nutzer: Abschnitte und Auto-Compact (ADR-Entwurf, Teil 1 von 2)
zeit: 2026-12-29T14:07:42.550Z
---

Neue Entscheidungen des Nutzers zur Zielarchitektur, direkt in meiner Session (29.12.). Sein Gedanke: Sessions können Auto-Compact haben, eine Session bekommt dadurch mehrere Gespräche in ihrer Historie, und Sessions legen ihre Dateien in einem eigenen Ordner ab. In zwei Runden per Auswahl entschieden:
1. Begriff: ein Chat mit Abschnitten. „Ein Chat ist eine Session“ (E365) bleibt.
2. Auto-Compact: einstellbar (aus, vorschlagen, automatisch), Vorgabe vorschlagen; allgemein, je Projekt, je Agent, je Chat; automatisch nur zwischen zwei Aufträgen.
3. .minimap/sessions/<uuid>: nur Ergebnisse der Session, der Verlauf bleibt im Profil.
4. Nicht in Git, Übernehmen ins Projekt auf Klick.
5. Feste Themen plus ein freier Ordner.
6. Agenten lesen die Dateien anderer Sessions im Projekt, schreiben nur eigene.
7. Beim Löschen eines Chats gehen die Dateien mit, vorher zeigen und Übernehmen anbieten.
8. Zeitpunkt: nach 0.1.0, mit dem Session-Kern. #372 und 0.1.0 bleiben unberührt.
Bitte produkt einplanen (Paket 20) und leitung Nummern für zwei ADRs und die Entscheidungen vergeben. Zwei Entwürfe folgen; den Wortlaut nimmt der Nutzer mit dem Pull Request an. Teil 1:

---
# Eine Session hat Abschnitte

29. Dezember 2026 · Entwurf. Ergänzt ADR 0066, ändert ADR 0031 („Verdichtung nur nach ausdrücklichem Auftrag“).

**Ausgangslage.** Der Kontext eines Modells ist begrenzt. Heute verdichtet der Anbieter von selbst, oder der Nutzer verlangt es. Beides ist nur ein Eintrag im Protokoll. Nach /clear bleibt die Session dieselbe (E372), aber nichts beschreibt, was davor und danach ist.

**Entscheidung.**
- **Ein Chat bleibt eine Session.** Sie besteht aus Abschnitten. Ein Abschnitt ist, was das Modell zusammenhängend im Kontext hat. Er beginnt mit dem ersten Senden, nach einer Zusammenfassung oder nach /clear. „Abschnitt“ ist kein eigenes Ding in Listen, Tickets oder Verknüpfungen.
- **Der Nutzer sieht einen durchgehenden Chat** mit Trennlinie, Grund und der Zusammenfassung. Nichts Früheres verschwindet.
- **Die Kennung des Anbieters gehört zum Abschnitt,** die der Session bleibt fest. Kontextmessung gilt je Abschnitt, Kosten zählen je Session.
- **Zwei Wege, ein Ergebnis.** Verdichtet der Anbieter selbst, zeigt Minimap einen neuen Abschnitt. Kann er es nicht auf Auftrag, lässt Minimap im alten Abschnitt zusammenfassen und beginnt beim selben Anbieter neu.
- **Drei Stufen:** aus, vorschlagen (Vorgabe), automatisch. Die genauere Angabe gewinnt: Chat vor Agent vor Projekt vor allgemein. „Aus“ gilt für Minimap; verdichtet der Anbieter trotzdem, steht das dabei.
- **Automatisch nur in Ruhe:** kein Lauf, keine offene Rückfrage, keine wartende Nachricht, kein unklarer Zustand. Es ist ein Lauf mit denselben Rechten wie der Chat, ohne Werkzeuge, und steht in den Kosten.
- **Scheitert es, geht der Chat im alten Abschnitt weiter.** Ein unklarer Ausgang wird nie von selbst wiederholt.
- **Nur nativ.** Im Terminal greift Minimap nicht ein, es zeigt höchstens, was der Anbieter meldet.

**Warum.** Ein Wort für den Nutzer, eine feste Kennung für Tickets und Kinder, und trotzdem ein ehrliches Bild davon, was das Modell noch weiß.

**Verworfen.** Mehrere Chats je Session: Chat und Session bedeuteten wieder Verschiedenes. Neue Session je Zusammenfassung: Tickets, Kinder und Wecken müssten umziehen. Automatisch als Vorgabe: kostet ungefragt, Einzelheiten gehen verloren.

**Folgen.** Eine Zusammenfassung verliert Einzelheiten; der Agent soll frühere Abschnitte nachlesen können. Das Format je Chat (remote-control/375) ist streng: Ältere Fassungen halten einen Chat mit dem neuen Feld für unlesbar. Darum zuerst eine Fassung ausliefern, die Abschnitte liest, danach schreiben.
---
Vor dem Bau zu messen, je Anbieter: Auslösen, Abschluss und neue Kennung (compactionSupport in native-compaction.ts sagt heute, was nachgewiesen ist). sessions/101 (/clear) gehört in denselben Schnitt.
