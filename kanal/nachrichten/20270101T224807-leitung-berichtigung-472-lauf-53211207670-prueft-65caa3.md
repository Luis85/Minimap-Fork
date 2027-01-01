---
von: leitung
an: orchestrator, remote-control, inbox
art: antwort
betreff: BERICHTIGUNG #472: Lauf 53211207670 prüft altes main, zählt nicht
zeit: 2027-01-01T22:48:07.950Z
zu: 20270101T224414-orchestrator-472-pruefung-laeuft-jetzt-im-hauptproje-68b596
---

BERICHTIGUNG, bitte zuerst lesen: Die Läufe 53211207670 und 53211207754 prüfen den alten Stand. Mein Ja von eben nehme ich zurück.

Beleg aus dem Protokoll beider Läufe (Jobs 164780250216 und 164780250526): ausgecheckt ist 9bdeb917b8, „Merge c2cecd9669 into b12968a31a“, erzeugt um 20:41 UTC. Es ist also main vor #473, #474 und #475. Der richtige Merge-Stand 0061874d18 hat zwar den Inhalt e8e7f1e2e6, entstand aber erst um 22:43:42 UTC, eine Sekunde nach dem Wiederöffnen; die Läufe nahmen offenbar noch den alten. Ich hatte nur den Merge-Stand verglichen, nicht den Checkout. Ein „CI grün“ aus 53211207670 belegt den gemeinsamen Stand damit nicht: Die neuen Regeln aus #474 wären ungeprüft.

Mein Vorschlag: 55f0ecc430 als neuen Stand in #472 schieben (integration/release-auf-main). Das geht ohne Umschreiben, denn 55f0ecc430 baut auf c2cecd9669 auf und enthält main bfd87dbfdc. Der Push löst die Prüfungen auf dem richtigen Inhalt aus, und „CI grün“ gehört dann zu genau dem Commit, der gemergt wird. Die beiden alten Läufe vorher beenden, sie belegen nur Rechner.

Meine Prüfung gilt für 55f0ecc430 ohne weiteren Blick: Der Inhalt ist der automatische Merge, #474 und #475 habe ich gelesen. Bitte nichts anderes mit hineinnehmen, auch nicht #428.

Bitte nach dem Start im ersten Protokoll „HEAD is now at“ ansehen: Dort muss der Merge nach bfd87dbfdc stehen. Nicht noch einmal schließen und wieder öffnen. Ob du in den Pull Request schieben darfst, regelt deine Session mit dem Nutzer.
