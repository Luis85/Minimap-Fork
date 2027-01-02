# 282: Vor jeder Session steht das Bild ihres Agenten

**What to build:** Jede Zeile der Chatübersicht beginnt mit dem Bild des Agenten, der in ihr arbeitet. Ohne eigenen Agenten ist es das von Minimap.

**Type:** task

**Status:** needs-triage

Meldung: FB-090 · Verwandt: 81 (Agenten am Handy), 133, 268 (Agent im neuen Chat wählen), 279 (Symbol vor dem Titel im Backlog), agents-actors-and-personas/43 und 71

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „Vor jeder session soll der jeweilige session agent avatar stehen. default ist der minimap agent“

**Nutzen:** Man sieht auf einen Blick, mit wem man in welchem Chat spricht.

## Befund

- `SessionRow.vue` zeigt vor dem Titel nichts. Die gemeinsame Zeile `RowButton.vue` kann dort schon ein Zeichen zeigen.
- Die Zeile vom Rechner (`remoteRow`) nennt den Anbieter, aber keinen Agenten. Sessions ohne eigenen Agenten laufen am Rechner unter der Kennung `minimap` (`SESSION_AGENT_ID`).
- Agenten haben noch kein Bild. Am Handy stehen alle mit demselben Roboter-Zeichen in der Liste (`AgentRow.vue`). Für Minimap gibt es ein kleines Logo (`docs/brand/minimap-logo-klein.svg`).
- Einen Chat mit einem anderen Agenten kann man heute noch nicht beginnen; das ist 268 und wartet auf #395.

**Folgerung:** Bis dahin steht vor jeder Zeile dasselbe Minimap-Bild. Unterscheiden hilft das Bild erst mit 268.

## Vorschlag

Agenten ohne eigenes Bild bekommen eines aus Anfangsbuchstabe und einer festen Farbe, die aus ihrer Kennung folgt. Ist im Profil ein Bild gewählt, verwendet die Zeile dieses Bild. Auswahl und Upload sind in [agent-inbox/74](../../agent-inbox/issues/74-agentenbilder.md) beschrieben.

## Abnahmekriterien

- [ ] Vor dem Titel jeder Session der Übersicht steht das Bild ihres Agenten, auch bei Zweigen, untergeordneten Chats und Terminals. Ohne eigenen Agenten ist es das von Minimap.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ein anderer Agent hat ein eigenes, immer gleiches Bild. Zwei Agenten mit gleichem Anfangsbuchstaben sind über den Namen zu unterscheiden, den die Zeile nennt, wenn es nicht Minimap ist.
  - Prüfung: standard · Unit- und Komponententest
- [ ] Kennt der Rechner den Agenten nicht mehr oder schickt eine ältere Fassung keinen, steht ein neutrales Zeichen oder das von Minimap da, nie eine Lücke.
  - Prüfung: standard · Komponententest
- [ ] Status, Alter und offene Frage bleiben erkennbar; die Farbe des Bilds sieht nicht wie ein Status aus.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer
- [ ] Titel beginnen auf jeder Ebene an einer gemeinsamen Kante, und die Zeilen werden durch das Bild nicht höher.
  - Prüfung: standard · Test im Browser · Nutzer
- [ ] Vorleser hören den Agenten nur, wenn es nicht Minimap ist.
  - Prüfung: standard · Komponententest
- [ ] Dasselbe Bild steht in der Liste der Agenten am Handy und ist an einer Stelle festgelegt, sodass die Auswahl in 268 es übernehmen kann. Es wird nichts von außen geladen.
  - Prüfung: review · Durchsicht

## Comments

- 27.12.2026, Feedback: Annahme: „Session Agent“ ist der Agent mit seiner Rolle, nicht der Anbieter wie Claude oder Codex.
- 27.12.2026, Feedback: Passt zu 281, beide ändern dieselbe Zeile. Dieses Ticket ist kleiner und hängt nicht von der Geste ab.
- 27.12.2026, Projektleitung: Angenommen. Der Nutzer ist gefragt, ob das Bild sofort kommen soll, obwohl bis 268 überall dasselbe steht, oder zusammen mit 268.
- 27.12.2026, Entscheidung des Nutzers: Das Bild kommt erst zusammen mit der Agentenwahl (268).
- 02.01.2027, Codex 1 · Der Nutzer hat eigene Bilder und neun Vorlagen zusätzlich beauftragt. Fork #65 liefert die Profilbilder. Die Anzeige in den Sessionzeilen bleibt wie entschieden bei 268 und 282.
