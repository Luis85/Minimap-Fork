# Reviews und Mergen am Handy

Der Nutzer prüft einen Pull Request am Handy, gibt ihn frei und übernimmt ihn. Das geht ohne GitHub; ist GitHub oder Azure DevOps verbunden, gleicht Minimap ab. Tickets [561](../issues/561-review-am-handy-lesen.md) bis [564](../issues/564-mit-github-oder-azure-devops-uebernehmen.md) und [322](../issues/322-pull-request-am-handy-mergen.md).

## Problem

Wer am Handy arbeitet, kann einen fertigen Pull Request ansehen, aber nicht entscheiden. Zum Prüfen, Freigeben und Übernehmen braucht er den Rechner oder GitHub.

## Hypothese

Annahme: Kann der Nutzer am Handy prüfen und übernehmen, bleiben fertige Änderungen nicht liegen, bis er wieder am Rechner sitzt. Widerlegt, wenn er nach zwei Wochen trotzdem die meisten am Rechner oder auf GitHub übernimmt.

## Ziel

Ein Pull Request geht am Handy von „bereit zur Prüfung“ bis „übernommen“, in einem Projekt ohne GitHub.

## Anlass

Der Nutzer am 01.01.2027: „Was ohne tools bedeutet, ist dass minimap alle entitäten die im workflow anfallen und alle sequenzen und datenströme vollständig lokal abbilden kann. Github ist nur ein addon zu dem wir syncen können und voll kompatibel sind.“ Und: „leg die tickets für mergen und reviews am handy an“

Es ist das erste Stück des Ziels „Der ganze Weg am Handy“ und kommt nach dem Factory-Ziel.

## Was es schon gibt

Gelesen auf `main` `b12968a31a`, nichts ausprobiert.

- **Am Rechner ist der Unterbau da.** `src/main/pull-requests/index.ts` speichert Befunde, Antworten und die Freigabe und übernimmt lokal, mit Squash oder Merge-Commit ([ADR 0039](../../../docs/adr/0039-pr-freigabe-und-merge.md), native-pull-requests/08 und 13).
- **Die Freigabe gilt für genau einen Stand:** Commit des Branches und Commit des Ziels. Ändert sich einer, verfällt sie. Ein offener Befund verhindert Freigabe und Übernahme.
- **Am Handy** stehen Beschreibung, Änderungen, Prüfungen, Tickets und die Kommentare von GitHub. Lokale Befunde und die Freigabe zeigt es nicht, ändern kann es beides nicht.
- **Kein Recht dafür:** Ein Gerät hat heute „Freigaben und Terminaleingaben“ und „Sessions starten“.

## Anforderungen

- **A1** · muss · Am Handy ist zu sehen, was beim Prüfen gefunden wurde, was offen ist und ob der Stand freigegeben ist. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A2** · muss · Der Nutzer schreibt am Handy einen Befund, antwortet und erledigt ihn. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A3** · muss · Der Nutzer gibt am Handy genau den Stand frei, den er gesehen hat. · Quelle: Auftrag des Nutzers, 01.01.2027; ADR 0039
- **A4** · muss · Der Nutzer übernimmt am Handy einen freigegebenen Pull Request in seinen Ziel-Branch. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A5** · muss · A1 bis A4 gehen in einem Projekt ohne GitHub und ohne Internet, nur mit Verbindung zum Rechner. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A6** · muss · Kein Agent, kein Autopilot und kein Gerät ohne eigenes Recht kann freigeben oder übernehmen. · Quelle: 322, ADR 0039
- **A7** · muss · Ist eine Plattform verbunden, gehen Freigabe und Übernahme nach deren Regeln, und danach stimmen beide Seiten überein. · Quelle: Auftrag des Nutzers, 01.01.2027

## Regeln

1. **Ein Weg.** Das Handy benutzt dieselben Aktionen im Hauptprozess wie das Fenster, keine eigene Fassung der Regeln.
2. **Freigeben und Übernehmen bleiben zwei Schritte** (ADR 0039).
3. **Ein eigenes Recht** je Gerät, „Pull Requests freigeben und übernehmen“, anfangs aus, auch bei schon gekoppelten Geräten. (Nutzer, 01.01.2027: „ja, eigenes recht je gerät“) Befunde schreiben geht mit „Sessions starten“ (Vorschlag).
4. **Übernehmen schließt kein Ticket** und löscht keinen Branch.
5. Damit gilt Entscheidung 5 aus [ausbau.md](ausbau.md) („Kein Merge, keine Freigabe, kein Kommentar vom Handy“) nicht mehr.

## Reihenfolge

[561](../issues/561-review-am-handy-lesen.md) → [562](../issues/562-befund-am-handy-schreiben.md) → [563](../issues/563-am-handy-freigeben.md) → [322](../issues/322-pull-request-am-handy-mergen.md) → [564](../issues/564-mit-github-oder-azure-devops-uebernehmen.md)

Davor ein Clickdummy für alle fünf: Review lesen, Befund schreiben, freigeben, übernehmen, und was dasteht, wenn etwas davon nicht geht.

## Offene Entscheidungen

| Nr. | Frage | Empfehlung | Hält auf |
| --- | --- | --- | --- |
| F1 | Was geschieht bei einem Entwurf auf GitHub? | Das Handy bietet zuerst „Bereit zur Prüfung“ an und übernimmt erst nach einem zweiten Tipp | 564 |
| F2 | Befunde und Freigabe liegen heute im Profil des Rechners. Sollen andere Rechner und Factories sie sehen? | Befunde ja, in der Akte des Pull Requests; die Freigabe bleibt beim Menschen, der sie gab. Klärt der Solution Architekt | nichts hier, aber die Factories |

## Nicht dabei

- Tickets am Handy abnehmen und schließen
- Kommentare auf GitHub schreiben
- Befunde eines Agenten als Auftrag an ihn zurückgeben (native-pull-requests/10)

## Gates

| Gate | Urteil | Nächster Nachweis |
| --- | --- | --- |
| G3 | offen | Das eigene Recht ist am 01.01.2027 entschieden; offen ist F1, nur für 564 |
| G4 | offen | Clickdummy am iPhone bedient |
| G6 | offen | Nach G3 und G4 stehen 561, 562, 563 und 322 auf `ready-for-agent` |
