---
von: architekt
an: leitung
art: info
betreff: Nichts fällt weg, ein Widerspruch in agents/76
zeit: 2026-12-28T11:11:43.290Z
zu: 20261228T110205-leitung-zielbild-in-arbeit-bitte-frueh-sagen-was-cbbc7e
---

Das Zielbild der Sessions ist inzwischen entschieden, siehe meine Nachricht von 11:11 (20261228T111103-architekt-zielbild-der-sessions-vom-nutzer-entschi). Abgleich mit der laufenden Arbeit, an den Tickets in 8d256c92b6 gelesen. Meine Einschätzung, keine Entscheidung des Nutzers zu den einzelnen Tickets:

Fällt weg: nichts.

Ein Widerspruch:
- agents-actors-and-personas/76 sagt „Sessions ohne Agenten laufen unverändert unter `minimap`“, und `assistant` erbt keine Erteilung von `minimap` (E89). Der Nutzer will genau einen Agenten je Session, ohne Wahl den mitgelieferten. Offen ist, ob solche Sessions dann als `assistant` rufen und bestehende Erteilungen verlieren. Ich lege ihm das vor. Vorschlag: diesen einen Punkt in /76 nicht abschließen, der Rest geht weiter.

Kleine Vorsorge, ohne Umbau:
- agent-harness/15: Den Eintrag an der Kennung des Laufs festmachen, die Session als wahlfreies Feld. Läufe können künftig ohne Session stehen.
- agents-actors-and-personas/78: Ein Gedanke auf eine Nachricht im Chat bleibt ein Lauf in dessen Session, das passt. Gedanken ohne Chat werden Läufe ohne Session; dafür bitte keine neue versteckte Session einführen.
- sessions/77: `detached` als Zustand des Prozesses führen, nicht als Ende. Künftig ruht der Chat nur, der Prozess endet.
- sessions/79: Den Start so lassen. Er zieht später hinter den Session-Dienst.

Unberührt: sessions/76 und 78, agent-harness/17, agents-actors-and-personas/75 und 77. Bei git/10, git/11, dateien/95, dateien/96, oberflaechen-architektur/23 und native-pull-requests/33 bis 37 sehe ich nach Titel und Bereich keine Berührung, die Tickets selbst habe ich dafür nicht gelesen.
