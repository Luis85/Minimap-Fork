# 249: „PR erstellen“ öffnet immer ein vorbefülltes Blatt für einen neuen Pull Request

**What to build:** Ein Tipp auf „PR erstellen“ öffnet in jedem Chat ein Blatt für einen neuen Pull Request. Es ist aus dem Zusammenhang des Chats vorbefüllt; der Nutzer ergänzt und ändert, was nötig ist, und legt ihn dann an.

**Type:** task

**Status:** needs-triage

Meldung: FB-053 · Verwandt: 212 (heutiger Knopf, wird hier geändert), 22 (Draft-PR einer Idee), 237 (Worktree einer Session), 238 (Verknüpfungen), 134 (Chat nach dem Zielbild)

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

- **Stufe 1:** Das Blatt öffnet immer, ist vorbefüllt und bearbeitbar. Angelegt wird dort, wo es heute schon geht.
- **Stufe 2:** Neuer Branch aus gewählten Dateien. Damit gehen auch Hauptordner, geteilter Worktree, ältere Commits und ein weiterer Pull Request.

| Feld | Vorbefüllt aus | Änderbar |
| --- | --- | --- |
| Titel | Name des Chats | ja |
| Beschreibung | Kernaussage des Chats, Commits, verknüpftes Ticket, Vorlage des Projekts | ja |
| Dateien | Änderungen dieses Chats, soweit bekannt | Auswahl (Stufe 2) |
| Branch | Branch des Chats, sonst ein neuer Name aus dem Titel | bei neuem Branch |
| Basis | Hauptbranch | ja |
| Repository, „öffentlich“ oder „privat“ | `origin` | nein |

## Abnahmekriterien

Vor dem Bau:

- [ ] Probe am iPhone des Nutzers: In einem Blatt mit Titel und mehrzeiliger Beschreibung bleibt bei offener Tastatur das Feld mit der Schreibmarke sichtbar, und Kopf und Blatt springen nicht.
  - Prüfung: review · am iPhone · Nutzer

Stufe 1:

- [ ] Der Knopf ist nie ohne Wirkung: Ein Tipp öffnet das Blatt, auch im Hauptordner, bei schon vorhandenem Pull Request, ohne Änderungen und während der Agent arbeitet. Ohne das Recht „Sessions starten“ fehlt er wie heute.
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

Stufe 2:

- [ ] Aus dem Hauptordner, einem geteilten Worktree und einem Branch mit älteren Commits entsteht ein Pull Request auf einem neuen Branch, der genau die gewählten Änderungen enthält. Dateien, Vormerkungen und Branch des Ordners, in dem der Chat arbeitet, sind danach unverändert.
  - Prüfung: critical · Test mit echtem Git je Fall
- [ ] Änderungen, die nicht sicher von diesem Chat stammen, sind als solche gekennzeichnet und nicht vorausgewählt.
  - Prüfung: critical · Unit-Test
- [ ] Bei schon vorhandenem Pull Request legt das Blatt einen weiteren auf einem neuen Branch an. Vorausgewählt sind nur Änderungen, die der vorhandene nicht enthält. Bauen sie auf ihm auf, ist er als Basis wählbar.
  - Prüfung: critical · Test mit echtem Git und falschem GitHub
- [ ] Doppeltes Antippen oder eine verlorene Antwort erzeugt genau einen Pull Request. Scheitert ein Schritt, geht keine Änderung verloren, und ein neuer Versuch ist möglich.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Verlangt das Projekt Git-Hooks oder Signaturen, umgeht Minimap sie weiterhin nicht und sagt, wie es am Rechner geht.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahmen: „Modal“ ist am Handy ein Blatt von unten wie „Mehr zum Chat“. Der Pull Request bleibt ein Draft wie in 212. Ideen behalten ihren eigenen Weg (22).
- 27.12.2026, Feedback: Offen, beim Nutzer angefragt: GitHub nimmt keinen Pull Request ohne Unterschied zur Basis an. Bis zur Antwort gilt: Ohne Änderungen öffnet das Blatt und nennt den Grund, legt aber nichts an. Die Alternative wäre ein leerer erster Commit, um einen Pull Request schon vor der Arbeit zu öffnen.
- 27.12.2026, Projektleitung: angenommen, der Nutzer löst damit die Sperre aus 212 ab. Der Schnitt passt, Stufe 2 wird ein eigenes Ticket (schreibt Feedback): Sie baut Git-Verhalten am Rechner und wird getrennt geprüft. Reihenfolge: Stufe 1 nach Schritt C und dem ersten Serverversuch, vor 248. Vorher die Probe am iPhone. `needs-triage` bleibt, bis Stufe 2 herausgelöst ist. Vorgabe: Das Blatt so bauen, dass #385 (Pull Request aus dem Chatbaum) dasselbe nutzt; keinen zweiten Weg zum Anlegen.
