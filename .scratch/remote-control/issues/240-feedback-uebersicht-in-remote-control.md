# 240: Feedback als Übersicht in Remote Control

**What to build:** Die Session „Feedback“ zeigt dem Nutzer alle Meldungen als geordnete Übersicht in Remote Control: was er prüfen kann, was gebaut wird, was wartet.

**Type:** task

**Blocked by:** 143

**Status:** ready-for-agent

Meldung: FB-044 · Verwandt: 143 (Berichte in Remote Control), 144 (Clickdummys), 135 (Backlog nach dem Zielbild), #390 (User Feedback)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026 an die Session „Feedback“: „Du musst in der Lage sein mir dein Feedback Backlog in einer ordentlichen Übersicht visualisieren zu können ohne, dass ich minimap verlassen muss.“

**Nutzen:** Bei über 40 Meldungen sieht der Nutzer auf einen Blick, was fertig ist und was er noch prüfen soll, ohne nachzufragen.

## Befund

**Belegt** (Dateien und 143 gelesen):

- Die Meldungen stehen als Tabelle mit sieben Spalten in `koordination/feedback.md`. Der Stand ist freier Text und lässt sich nicht sortieren oder filtern.
- 143 bringt Berichte mit Tabellen, Kennzahlen und Status in den Chat und an eine feste Stelle je Projekt. Das deckt die Darstellung ab.
- Offen lässt 143, wie die Übersicht aktuell bleibt und wie man von einer Meldung zu ihrem Ticket kommt.

## Abnahmekriterien

- [ ] Die Übersicht öffnet sich in Remote Control mit einem Tipp, aus dem Chat und aus der Liste der Berichte, ohne Browser oder fremden Dienst.
  - Prüfung: standard · E2E
- [ ] Oben stehen Zahlen je Stand, darunter die Meldungen in Gruppen: Bitte prüfen, Kommt mit dem nächsten Update, In Arbeit oder als Nächstes, Später, Wartet auf Einordnung, Zurückgestellt, Erledigt. Jede Meldung steht in genau einer Gruppe; die Zahlen stimmen mit `feedback.md` überein.
  - Prüfung: standard · Abgleich mit `feedback.md`
- [ ] Jede Meldung zeigt Kennung, Titel, Art und Dringlichkeit in höchstens zwei Zeilen. Der Stand ist auch ohne Farbe erkennbar.
  - Prüfung: review · Bilder · Nutzer
- [ ] Ein Tipp auf eine Meldung öffnet ihr Ticket in Remote Control, „Zurück“ führt an dieselbe Stelle der Übersicht.
  - Prüfung: standard · E2E
- [ ] Es gibt eine Übersicht, die bei jeder Änderung an `feedback.md` erneuert wird, statt vieler alter. Sie nennt Datum und Uhrzeit ihres Stands.
  - Prüfung: standard · in der laufenden App
- [ ] Bei 390 und 320 px ist alles ohne seitliches Rollen lesbar.
  - Prüfung: standard · E2E

## Comments

- 27.12.2026, Feedback: Annahmen: Gemeint ist eine Übersicht zum Ansehen, nicht zum Bearbeiten. Sobald 143 da ist, legt die Session „Feedback“ sie selbst an; zu bauen ist nur, was 143 dafür fehlt, vor allem der Tipp zum Ticket. Bis dahin zeigt sie den Stand als Tabelle im Chat.
- 27.12.2026, Projektleitung: Angenommen. Den Tipp zum Ticket bringt 143 mit; die Übersicht legt die Session „Feedback“ danach selbst an, der Nutzer erlaubt es dort einmal.
