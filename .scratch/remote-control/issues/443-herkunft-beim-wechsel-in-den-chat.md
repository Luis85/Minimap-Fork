# 443: Der Agent erfährt, von welcher Seite der Nutzer in den Chat kam

**What to build:** Wechselt der Nutzer am Handy von irgendeiner Seite in einen Chat, steht dem Agenten diese Seite als Kontext zur Verfügung. „Der Knopf dort stört mich“ genügt dann.

**Type:** task

**Blocked by:** 353

**Status:** needs-triage

Meldung: FB-156 · Verwandt: 444 (Klickpfad), 291 (Meine Ansicht), 353 (Schalter „Ansicht teilen“), 384 (Blatt mit den geteilten Daten), 252 (Agent sieht die offene Session)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 29.12.2026: „wenn ich von irgendeiner seite zurück in den chat wechsle soll meine origin view dem agenten im kontext zur verfügung stehen. Er soll auch meinen klickpfad zur Verfügung bekommen. Ziel ist, dass der Agent alle informationen erreichen kann um mit mir gemeinsam die ui/ux von minimap zu verbessern“

Der Nutzer am 29.12.2026, als Anwendungsfall: „Wenn ich auf der PR Detail Seite auf eine der verlinkten Sessions klicke möchte ich, dass die Session weiß wo ich hergekommen bin.“

**Nutzen:** Was einem auf einer Seite auffällt, sagt man im Chat, ohne die Seite zu beschreiben oder ein Bildschirmfoto zu machen.

## Befund

**Belegt** (nur gelesen):

- „Meine Ansicht“ (291) hält fest, was im Moment des Tippens zu sehen ist (`use-own-view.ts`, `read`). Im Chat ist das der Chat selbst; die Seite davor geht verloren.
- 353 lässt im eigenen Chat ausdrücklich keinen Verweis mitgehen. Genau dort fehlt die Herkunft.
- Die Handyseite führt für „Zurück“ schon eine Liste der besuchten Ansichten (`use-route.ts`, `trail`).

**Vermutet:** Aus dieser Liste lässt sich die letzte Ansicht außerhalb des Chats bestimmen. Filter und Sortierung stehen nicht im Weg und müssen beim Verlassen festgehalten werden.

## Entscheidung

Der Nutzer am 29.12.2026 (a): Die Herkunft geht nur mit, wenn „Ansicht teilen“ an ist. Der Schalter ist der aus 353, anfangs aus, und das Gerät merkt sich die Wahl.

## Abnahmekriterien

- [ ] Leitfall: Der Nutzer tippt auf der Detailseite eines Pull Requests auf eine verknüpfte Session und schreibt dort „Schau dir das mal an“. Der Agent weiß ohne Rückfrage, welcher Pull Request gemeint ist: Nummer, Titel, Branch und der Reiter, der offen war.
  - Prüfung: critical · Komponententest, Test am Hauptprozess · Nutzer
- [ ] Das Öffnen der Session allein startet keine Antwort und schickt nichts ab; die Herkunft geht mit der ersten Nachricht mit.
  - Prüfung: critical · Komponententest
- [ ] Kommt der Nutzer von einer anderen Seite in einen Chat, zeigt das Eingabefeld die Herkunft, etwa „Von: Backlog · Features“. Das gilt für jeden Weg: verknüpfte Session auf einer Detailseite, Reiter, Zurück, Wischen, Verweis und Sprung aus einer Meldung.
  - Prüfung: standard · Komponententest je Weg · Nutzer
- [ ] Ist „Ansicht teilen“ an, geht die Herkunft mit der nächsten Nachricht mit. Ist es aus, geht nichts mit. Ist es aus, zeigt das Eingabefeld auch keine Herkunft.
  - Prüfung: critical · Komponententest, Vertragstest · Nutzer
- [ ] Der Agent erkennt, dass es die Seite vor dem Chat ist, und bekommt dieselben Angaben wie bei 291: Seite, Eintrag, Reiter, Filter, Sortierung, Zeitpunkt.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Festgehalten wird der Stand beim Verlassen der Seite. Ändert sich dort später etwas, bleibt die Angabe, wie sie war.
  - Prüfung: standard · Komponententest
- [ ] Die Herkunft geht einmal mit, nicht mit jeder weiteren Nachricht. Nach einem neuen Seitenwechsel gilt die neue.
  - Prüfung: standard · Komponententest
- [ ] Kommt man aus einem anderen Chat, ist dieser die Herkunft, nur als Verweis und ohne Inhalt.
  - Prüfung: critical · Unit-Test
- [ ] Liegt die Seite in einem anderen Projekt, gelten die Regeln aus 291. Es gehen nur Verweise mit, keine Texte und keine Bilder.
  - Prüfung: critical · Test am Hauptprozess mit zwei Projekten
- [ ] Die Herkunft lässt sich vor dem Senden entfernen; ein Tipp darauf öffnet das Blatt aus 384.
  - Prüfung: standard · Komponententest

## Comments

- 29.12.2026, Feedback: Angelegt. Annahme: Es geht um das Handy. Am Rechner nennt `view_show` nur die gegenwärtige Ansicht; eine Herkunft dort wäre ein eigenes Ticket.
- 29.12.2026, Feedback: Anwendungsfall des Nutzers als Leitfall ergänzt. Annahme: „Die Session weiß“ heißt mit der ersten Nachricht, nicht schon beim Öffnen.
- 29.12.2026, Feedback: Entscheidung a eingetragen; sie gilt auch für den Klickpfad in 444.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“ auf die Empfehlung): kommt in 0.1.1,** nicht in #372 und nicht in 0.1.0.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.
