# 384: Ein Tipp auf die geteilte Ansicht zeigt, welche Daten mitgehen

**What to build:** Tippt man im Eingabefeld auf die geteilte Ansicht, öffnet sich ein Blatt, das genau zeigt, was der Agent bekommt.

**Type:** task

**Status:** needs-triage

Meldung: FB-146 · Verwandt: 291 (Meine Ansicht), 353 (Schalter „Ansicht teilen“), 383

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

„Wenn ich auf die geteilte view tappe möchte ich in einem modal sehen welche Daten geteilt werden“ (29.12.2026)

**Nutzen:** Man sieht vor dem Senden, was der Agent erfährt und was nicht, und kann es zurücknehmen.

## Befund

**Belegt** (nur gelesen):

- Der Eintrag im Eingabefeld zeigt Zeichen und Titel und lässt sich entfernen; ein Tipp darauf tut nichts (`MentionList.vue`).
- Mit geht laut `own-view.ts` und `mentions.ts`: Seite, geöffneter Eintrag mit Titel und Kennung, bei Pull Requests auch Nummer und Branch, Reiter, Filter und Sortierung, Projekt und Zeitpunkt. Texte aus Chats, Entwürfen oder Suchfeldern gehen nicht mit, auch kein Bild.
- Bei einem anderen Projekt lässt der Rechner Kennungen, Nummer und Branch weg. Was wirklich ankommt, entscheidet also erst er.

## Abnahmekriterien

- [ ] Ein Tipp auf die geteilte Ansicht öffnet ein Blatt. Es nennt Seite, Eintrag, Reiter, Filter, Sortierung, Projekt und Zeitpunkt mit verständlichen Wörtern; was fehlt, steht nicht da.
  - Prüfung: critical · Komponententest je Seite · Nutzer
- [ ] Das Blatt zeigt dasselbe, was der Agent bekommt. Gehört die Ansicht zu einem anderen Projekt, zeigt es nur, was dann mitgeht, und sagt warum.
  - Prüfung: critical · Vertragstest: Angaben im Blatt gegen die Angaben am Rechner, eigenes und anderes Projekt · standard
- [ ] Ein Satz sagt, dass keine Inhalte und keine Bilder mitgehen.
  - Prüfung: standard · Komponententest
- [ ] Vom Blatt aus lässt sich die Ansicht entfernen. Nach dem Schließen sind Text und Anhänge unverändert.
  - Prüfung: standard · Komponententest
- [ ] Der Knopf zum Entfernen am Eintrag öffnet das Blatt nicht.
  - Prüfung: standard · Komponententest
- [ ] Kommt der Schalter aus 353, öffnet dessen Anzeige dasselbe Blatt.
  - Prüfung: standard · Komponententest
- [ ] Mit Tastatur und Vorleser erreichbar, Texte in Deutsch und Englisch.
  - Prüfung: standard · Komponententest

## Comments

- 29.12.2026, Feedback: angelegt aus FB-146. Annahme: Gemeint ist der Eintrag im Eingabefeld vor dem Senden. In einer gesendeten Nachricht öffnet ein Tipp seit 291 die Stelle selbst; das bleibt so.
- 29.12.2026, Projektleitung: Angenommen, nach dem Merge von #372 und vor 0.1.0, im selben Pull Request wie 351 und 353. Die Annahme zum Eintrag vor dem Senden gilt.
- 02.01.2027, Product Manager: Entscheidung des Nutzers: nicht mehr in 0.1.1, sondern im gemeinsamen Eingabefeld für Rechner und Handy (composer/07 und 10, Entwurf in Fork-PR 62). **Bitte nicht einzeln bauen.** Die Kriterien hier gelten weiter, bis sie dort stehen; danach schließt der Nutzer dieses Ticket.
