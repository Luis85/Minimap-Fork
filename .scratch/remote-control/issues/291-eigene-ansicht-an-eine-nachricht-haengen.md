---
stage: verify
---

# 291: Die eigene Ansicht vom Handy an eine Nachricht hängen

**What to build:** Über das Plus im Eingabefeld gibt man dem Agenten mit, was man am Handy gerade sieht: Seite, geöffneter Eintrag, Filter. Er bekommt Verweise, keine Abschrift.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-099 · Verwandt: 243 (Menü am Plus), 246 (Einträge aus Minimap), 252 (Agent sieht die offene Session), 269 (verknüpfte Session), 288, 292 (Bildschirmfoto), agenten-zugriff/08

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „Im remote composer möchte ich auch die möglichkeit haben meinen state/mein view dem agent freizugeben.“

**Nutzen:** „Das hier stimmt nicht“ genügt. Der Agent weiß, welche Seite und welcher Eintrag gemeint sind, ohne dass man sie beschreibt.

## Befund

- Am Rechner gibt es das: `view_show` nennt die Ansicht eines Fensters als Verweise, und der Schalter „Seite mitsenden“ entscheidet, ob ein Agent sie lesen darf. Das Handy kommt darin nicht vor.
- 252 (freigegeben) bringt den Teil, bei dem der **Agent fragt**, und zwar nur, welche Session offen ist. Hier geht es darum, dass der **Nutzer** seine Ansicht mitgibt, auch wenn sie keine Session ist.
- Seit 269 schreibt man von jeder Seite in eine laufende Session. Gerade dann ist die Ansicht nützlich: Der Chat, in den man schreibt, ist nicht das, was man sieht.
- Die Stelle kennt die Handyseite vollständig (`route.ts`): Reiter, Pull Request samt Reiter, Session, Ticket, Bericht. Dazu kommen Filter und Sortierung.
- Einträge aus Minimap lassen sich seit 246 anhängen; der Weg an der Nachricht ist also da.

## Abnahmekriterien

- [x] Das Menü am Plus bietet „Meine Ansicht“. Ein Tipp hängt sie an, und am Feld steht mit einem Wort, was mitgeht, etwa „Backlog, gefiltert nach Review“. Sie lässt sich wieder entfernen.
  - Prüfung: standard · Komponententest je Seite · Nutzer
- [x] Der Agent bekommt Seite, geöffneten Eintrag mit Kennung und Titel, Filter und Sortierung und den Zeitpunkt. Daraus findet er den Eintrag mit seinen eigenen Werkzeugen.
  - Prüfung: standard · Test am Hauptprozess · Nutzer
- [x] Festgehalten wird die Ansicht beim Anhängen. Blättert der Nutzer vor dem Senden weiter, bleibt die alte dran, und das Feld zeigt, welche.
  - Prüfung: critical · Komponententest
- [x] Mitgegeben werden nur Verweise: kein Text aus Chats, Entwürfen oder dem Eingabefeld, keine Zugangsdaten, keine Angaben zum Gerät.
  - Prüfung: critical · Unit-Test je Seite
- [x] Gehört die Ansicht zu einem anderen Projekt als die Session, sagt es das Feld vor dem Senden. Der Agent bekommt dadurch keinen Zugriff auf das andere Projekt.
  - Prüfung: critical · Test am Hauptprozess mit zwei Projekten
- [x] Nichts geht von selbst mit: Ohne den Tipp auf „Meine Ansicht“ erfährt der Agent durch die Nachricht nichts davon.
  - Prüfung: critical · Komponententest
- [x] Die Nachricht im Verlauf zeigt die angehängte Ansicht, und ein Tipp öffnet die Stelle, wenn es sie noch gibt.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen: „State/View freigeben“ heißt einmal je Nachricht, nicht dauernd. Eine dauernde Freigabe, bei der der Agent jederzeit nachsieht, ist 252 mit seinem Schalter. Vorschlag: denselben Bau der Ansicht für beide nutzen, also 252 und dieses Ticket zusammen.
- 27.12.2026, Projektleitung: Freigegeben, zusammen mit 252, nach 285 und 286. Beide nutzen denselben Bau der Ansicht.
- 28.12.2026, Umsetzung: Gebaut (`halt/372-291`, noch nicht gepusht). „Meine Ansicht“ steht im Menü am Plus; die Ansicht ist eine weitere Art von Eintrag aus Minimap, höchstens eine je Nachricht, ein neuer Tipp ersetzt die alte. **Zu 2:** Der Agent bekommt Seite, Eintrag, Filter, Sortierung und Zeitpunkt (`mentions.test.ts`). **Zu 3, 6 und 7:** `OwnView.test.ts`. **Zu 4:** Gelesen wird nur der Weg, nie das Gezeigte; je Seite geprüft (`own-view.node.test.ts`). **Zu 5:** Welches Projekt das eigene ist, entscheidet der Rechner. Aus einem anderen gehen nur Seite, Titel und Projektname mit, keine Kennung, kein Branch, kein Ordner; mit zwei Projekten, einer erfundenen Kennung und einem bloßen Namen geprüft. Heißen zwei offene Projekte gleich, gilt eine Ansicht ohne eigene Kennung als fremd.
- 28.12.2026, Umsetzung: Grenzen: Eine Ansicht der Chats führt im Verlauf nur auf den Reiter, die gespeicherte Ordnung ändert sie nicht. Eine App von vor dem Restpaket hält einen Bestand mit einer solchen Nachricht für beschädigt; das Restpaket liest tolerant und muss deshalb vorher laufen (`docs/breaking-changes.md`). Bild: `bilder/291-meine-ansicht.png` (390 und 320 px).
- 28.12.2026, Umsetzung: CI grün auf `a4c0f32717`, läuft in der App. Belegt durch `OwnView.test.ts`, `own-view.node.test.ts` und `mentions.test.ts`.
