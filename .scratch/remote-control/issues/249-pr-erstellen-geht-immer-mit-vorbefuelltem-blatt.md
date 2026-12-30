# 249: „PR erstellen“ öffnet immer ein vorbefülltes Blatt für einen neuen Pull Request

**What to build:** Ein Tipp auf „PR erstellen“ öffnet in jedem Chat ein Blatt für einen neuen Pull Request. Es ist aus dem Zusammenhang des Chats vorbefüllt; der Nutzer ergänzt und ändert, was nötig ist, und legt ihn dann an.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-053 · Verwandt: 212 (heutiger Knopf, wird hier geändert), 22 (Draft-PR einer Idee), 237 (Worktree einer Session), 238 (Verknüpfungen), 250 (neuer Branch aus gewählten Dateien), 134 (Chat nach dem Zielbild)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „wenn ich auf den create PR button clicke soll es immer möglich sein einen neuen PR zu öffnen. Es öffnet sich ein modal der weitestgehend vorbefüllt ist aus dem kontext. Je nachdem aber dann vom User finalisiert werden muss“

**Nutzen:** Der Weg zum Pull Request endet nicht mehr an einem gesperrten Knopf. Was fehlt, klärt der Nutzer im Blatt, statt an den Rechner zu gehen.

**Geändert gegenüber 212:** Dort hatte der Nutzer am 26.12.2026 entschieden, dass der Knopf im Hauptordner gesperrt ist. „Immer möglich“ löst das ab.

## Befund

**Belegt** (nur gelesen):

- Hat der Chat schon einen offenen Pull Request, führt der Knopf nur dorthin (`tap` in `use-work.ts`). Einen weiteren kann er nicht anlegen.
- Der Rechner lehnt außerdem ab: im Hauptordner (`main`), wenn im selben Worktree ein Chat aus einem anderen Gespräch gearbeitet hat (`shared`), bei Commits von vor dem Worktree (`foreign`), ohne eigenen Branch (`branch`), ohne Änderungen (`empty`) und während der Agent arbeitet (`busy`) (`chat-publisher.ts`, `work-publish.ts`).
- Vor dem Anlegen stehen Titel, Ziel und Dateien nur zum Lesen da (`WorkBar.vue`). Der Titel kommt aus dem Namen des Chats, die Beschreibung ist immer leer (`body: ''`), Basis und Dateien sind nicht wählbar.
- Zu einem Branch, der schon einen offenen Pull Request hat, liefert der Rechner dessen Nummer, statt einen neuen anzulegen.

**Folgerung:** Ein neues Blatt allein reicht nicht. Für die abgelehnten Fälle muss der Rechner die gewählten Änderungen in einen eigenen neuen Branch übernehmen können, ohne den Ordner zu verändern, in dem der Chat arbeitet.

## Vorschlag

Das Blatt öffnet immer, ist vorbefüllt und bearbeitbar. Angelegt wird dort, wo es heute schon geht. Der neue Branch aus gewählten Dateien, für Hauptordner, geteilten Worktree, ältere Commits und einen weiteren Pull Request, ist 250.

| Feld | Vorbefüllt aus | Änderbar |
| --- | --- | --- |
| Titel | Name des Chats | ja |
| Beschreibung | Kernaussage des Chats, Commits, verknüpftes Ticket, Vorlage des Projekts | ja |
| Dateien | Änderungen dieses Chats, soweit bekannt | Auswahl mit 250 |
| Branch | Branch des Chats, sonst ein neuer Name aus dem Titel | mit 250 |
| Basis | Hauptbranch | ja |
| Repository, „öffentlich“ oder „privat“ | `origin` | nein |

## Abnahmekriterien

Vor dem Bau:

- [ ] Probe am iPhone des Nutzers: In einem Blatt mit Titel und mehrzeiliger Beschreibung bleibt bei offener Tastatur das Feld mit der Schreibmarke sichtbar, und Kopf und Blatt springen nicht.
  - Prüfung: review · am iPhone · Nutzer

Blatt:

- [ ] Ein Eintrag im Menü „⋯“ öffnet das Blatt in jedem Chat, auch im Hauptordner, ohne Änderungen, bei schon offenem Pull Request und während der Agent arbeitet. Der Knopf im Eingabefeld öffnet dasselbe Blatt; wann er dasteht, sagen 270 und 277. Ohne das Recht „Sessions starten“ fehlen beide.
  - Prüfung: standard · Komponententest je Fall
- [ ] Alle Felder der Tabelle sind beim Öffnen ausgefüllt, soweit der Rechner sie kennt. Was fehlt, ist am Feld benannt. Es startet dafür kein Lauf des Agenten.
  - Prüfung: standard · Komponententest
- [ ] Titel, Beschreibung und Basis lassen sich ändern und kommen genau so auf GitHub an. Kommt ein neuer Stand herein, bleiben Eingaben des Nutzers stehen; auch nach versehentlichem Schließen sind sie noch da.
  - Prüfung: standard · Test am Hauptprozess mit falschem GitHub, Komponententest
- [ ] Gibt es zum Chat schon einen offenen Pull Request, steht er oben im Blatt und lässt sich mit einem Tipp öffnen.
  - Prüfung: standard · Komponententest
- [ ] Nichts verlässt den Rechner vor der Bestätigung. Repository und „öffentlich“ oder „privat“ stehen neben dem Knopf zum Anlegen; der Text, der veröffentlicht wird, ist vorher ganz zu sehen.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Geht das Anlegen gerade nicht, nennt das Blatt den Grund und den nächsten Schritt. Arbeitet der Agent noch, lässt sich alles ausfüllen und nach dem Lauf anlegen.
  - Prüfung: standard · Komponententest je Grund

## Comments

- 27.12.2026, Feedback: Annahmen: „Modal“ ist am Handy ein Blatt von unten wie „Mehr zum Chat“. Der Pull Request bleibt ein Draft wie in 212. Ideen behalten ihren eigenen Weg (22).
- 27.12.2026, Feedback: Stufe 2 steht auf Bitte der Projektleitung in 250, samt der offenen Frage zum Pull Request ohne Änderungen. Hier gilt: Ohne Änderungen öffnet das Blatt, nennt den Grund und legt nichts an.
- 27.12.2026, Projektleitung: angenommen, der Nutzer löst damit die Sperre aus 212 ab. Der Schnitt passt, Stufe 2 wird ein eigenes Ticket (schreibt Feedback): Sie baut Git-Verhalten am Rechner und wird getrennt geprüft. Reihenfolge: Stufe 1 nach Schritt C und dem ersten Serverversuch, vor 248. Vorher die Probe am iPhone. `needs-triage` bleibt, bis Stufe 2 herausgelöst ist. Vorgabe: Das Blatt so bauen, dass #385 (Pull Request aus dem Chatbaum) dasselbe nutzt; keinen zweiten Weg zum Anlegen.
- 27.12.2026, Projektleitung: freigegeben. Zuerst die Probe am iPhone, erst danach bauen.
- 27.12.2026, Entscheidung des Nutzers (FB-075): Hat der Chat schon einen offenen Pull Request, fehlt der Knopf im Eingabefeld (270). Annahme von Feedback: „Immer möglich“ bleibt über das Menü „⋯“ erhalten.
- 27.12.2026, Entscheidung des Nutzers (FB-085): Der Knopf im Eingabefeld erscheint nur bei Änderungen im Branch des Chats (277). „Immer möglich“ gilt damit für das Menü „⋯“.
- 27.12.2026, Projektleitung: **Sprache, vom Nutzer entschieden:** Auch in Chat und Mindmap heißt es „Arbeit“ statt „PR“ oder „Pull Request“, wie im Backlog (323). Das gilt für alle Beschriftungen aus diesem Ticket; Wörter in Anführungszeichen oben sind entsprechend zu lesen. Den genauen Wortlaut zeigt der Clickdummy. Dieses Ticket stellt auch die schon vorhandenen Texte in Chat und Mindmap um.
