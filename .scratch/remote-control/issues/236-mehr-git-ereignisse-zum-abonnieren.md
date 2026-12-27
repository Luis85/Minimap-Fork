---
stage: verify
resolved_from: ready-for-agent
---

# 236: Mehr Ereignisse von Git und GitHub zum Abonnieren

**What to build:** Der Katalog kennt weitere Ereignisse rund um Pull Requests und Branches, sodass ein Agent erfährt, was seine Arbeit blockiert oder freigibt.

**Type:** task

**Blocked by:** 142

**Status:** resolved

Meldung: FB-040 · Verwandt: 138 (Ereignisse abonnieren), 142 (Commit in einem Branch auf GitHub), 233 (Ereignis im Verlauf), architecture/131 (Ereignisse von Git), workflows/71 (Ereignisse der Pull Requests)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Wir brauchen auch mehr git ereignisse auf die die agents subscriben können“. Welche, hat er nicht genannt; die Auswahl unten ist ein Vorschlag. Kurz darauf ausdrücklich: „wir brauchen auch das event wenn commits in einem branch passiert sind.“

**Nutzen:** Agenten arbeiten von selbst weiter, sobald etwas geschieht, statt nachzufragen oder regelmäßig nachzusehen.

## Befund

**Belegt** (Katalog der laufenden App und Code gelesen):

- **Vorhanden, auf diesem Rechner:** Branch gewechselt, HEAD bewegt, Zustand der Arbeitskopie, Stand gegenüber dem Upstream, Worktree angelegt oder entfernt.
- **Vorhanden, Pull Requests:** geöffnet, bereit zur Prüfung, Label dazu, Prüfungen fertig, Review abgegeben, gemergt; dazu mit 142 ein neuer Commit.
- **Es fehlen** unter anderem: geschlossen ohne Merge, Konflikt mit dem Zielbranch, neuer Kommentar, erste rote Prüfung, neuer Stand eines Branches ohne Pull Request.
- `pr-watch.ts` liest je Durchgang schon Zustand, Entwurf, Labels, Reviews und die Zahl der Prüfungen je Ergebnis. Kommentare und Konflikte fragt es nicht ab.

## Vorschlag

| Stufe | Ereignis | Woher |
| --- | --- | --- |
| 1 | Pull Request geschlossen ohne Merge | schon gelesen |
| 1 | Zurück zum Entwurf | schon gelesen |
| 1 | Erste rote Prüfung, während andere noch laufen | schon gelesen |
| 1 | Label entfernt | schon gelesen |
| 2 | Konflikt mit dem Zielbranch entstanden oder gelöst | Feld in derselben Abfrage |
| 2 | Neuer Kommentar oder neue Anmerkung im Code | Anzahl und Zeitpunkt in derselben Abfrage |
| 2 | Review angefragt | Feld in derselben Abfrage |
| 1, vom Nutzer gewünscht | Neue Commits in einem beliebigen Branch auf GitHub, auch ohne Pull Request, etwa `main` | eigene Abfrage, nur für abonnierte Branches |
| 3 | Neue Version oder neuer Tag veröffentlicht | eigene Abfrage, nur wenn abonniert |

Jede Stufe ist für sich nützlich und kann ein eigener Push sein.

## Abnahmekriterien

- [x] Jedes neue Ereignis meldet sich je Vorgang genau einmal. Der erste Abgleich nach dem Start meldet nichts Altes als neu, und Verpasstes wird nach einem Neustart einmal nachgeholt.
  - Prüfung: critical · Unit-Test je Ereignis
- [x] Ein Agent abonniert einen Branch mit seinem Namen und wird bei neuen Commits darin einmal geweckt, gleich ob der Branch einen Pull Request hat, hier ausgecheckt ist oder nur auf GitHub liegt. Dieselben Commits wecken nicht zweimal, wenn auch `git.head-moved` oder `pull-requests.commit-pushed` zutrifft.
  - Prüfung: critical · Unit-Test je Fall
- [x] Das Ereignis für Commits in einem Branch lässt sich nur mit genau einem Branchnamen abonnieren. Ohne Branch, mit leerem Namen oder nur mit einem Anfang (`prefix`) lehnt das Werkzeug ab, legt nichts an und sagt dem Agenten, dass er den Branch nennen muss. Für mehrere Branches braucht es mehrere Abos.
  - Prüfung: critical · Unit-Test je Fall
- [x] Beschreibung des Werkzeugs und `autopilots_events` nennen den Branch als Pflichtangabe, sodass der Agent ihn schon beim ersten Versuch mitgibt. Die Freigabe zeigt dem Nutzer den Branch.
  - Prüfung: standard · Unit-Test
- [x] Die Weckung nennt Branch, alten und neuen Commit und, wo bekannt, die Zahl der Commits. Ein überschriebener Verlauf (Force-Push) ist als solcher genannt, ein gelöschter Branch beendet das Abo mit Grund.
  - Prüfung: standard · Unit-Test
- [x] Die Ereignisse lassen sich nach Nummer, Branch und Zielbranch filtern, wie die vorhandenen.
  - Prüfung: standard · Unit-Test
- [x] Titel, Kommentartexte und Namen von Personen stehen nie in der Weckung. Bei einem Kommentar steht nur, dass es einen gibt, und ob er von jemandem mit Schreibrecht stammt. Angaben von außen sind gekennzeichnet (138).
  - Prüfung: critical · Unit-Test
- [x] Was der Chat selbst auslöst, weckt ihn nicht, etwa sein eigener Kommentar oder sein eigenes Schließen.
  - Prüfung: critical · Unit-Test
- [x] Ist nichts davon abonniert und kein Autopilot aktiv, fragt Minimap GitHub nicht häufiger als heute. Der Mehrverbrauch mit Abo ist gemessen und steht in den Comments.
  - Prüfung: critical · Unit-Test und Messung
- [x] Meldet GitHub einen Konflikt vorübergehend als „unbekannt“, entsteht daraus kein Ereignis.
  - Prüfung: critical · Unit-Test
- [x] Für Autopiloten gilt bei jedem neuen Ereignis der vorhandene Schutz vor Schleifen. Kommentare Fremder in öffentlichen Repositorys starten keinen Autopiloten.
  - Prüfung: critical · Unit-Test
- [x] Auch einen Chat weckt ein Kommentar nur, wenn er von jemandem mit Schreibrecht stammt. Kommentare Fremder wecken ihn nur, wenn das Abo sie ausdrücklich einschließt und die Freigabe das sagte.
  - Prüfung: critical · Unit-Test
- [x] `autopilots_events` nennt jedes neue Ereignis mit Feldern und einem verständlichen Satz, auf Deutsch und Englisch; Freigabe (235) und Verlauf (233) benutzen dieselben Worte.
  - Prüfung: standard · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahme: Mit „git ereignisse“ sind auch Ereignisse auf GitHub gemeint; örtliche gibt es schon mehrere.
- 27.12.2026, Projektleitung: Angenommen für Stufe 1 und 2, je ein Push. Im Alltag fehlen am meisten: erste rote Prüfung, Konflikt mit dem Zielbranch, neuer Kommentar. Stufe 3 erst bei Bedarf. Das Kriterium zu Kommentaren Fremder ist von mir: Das Repository ist öffentlich.
- 27.12.2026, Feedback: Der Nutzer braucht das Ereignis für Commits in einem Branch ausdrücklich. Es rückt darum von Stufe 3 in Stufe 1; zwei Kriterien dazu ergänzt. Von Stufe 3 bleibt nur „neue Version oder neuer Tag“. Die Projektleitung entscheidet über die Freigabe.
- 27.12.2026, Projektleitung: Nachtrag freigegeben: Commits in einem beliebigen Branch gehören zu Stufe 1, der Nutzer braucht sie ausdrücklich. Meine Einordnung „Stufe 3 erst bei Bedarf“ gilt nur noch für neue Versionen und Tags.
- 27.12.2026, Feedback: Der Nutzer: „Der Agent muss einen Branch zum filtern angeben, sonst würde er ständig und bei allem geweckt werden“. Zwei Kriterien ergänzt. Vorschlag: Für `git.head-moved` und `pull-requests.commit-pushed` ebenso einen Branch oder eine Nummer verlangen, wenn ein Chat sie abonniert; bitte beim Bau prüfen, ob das bestehende Abos bricht.
- 27.12.2026, Projektleitung: Ja, ein Filter ist auch bei `git.head-moved` (Branch oder Arbeitskopie) und `pull-requests.commit-pushed` (Nummer oder Branch) Pflicht, wenn ein Chat sie abonniert. Ohne ihn lehnt `chat_subscribe` ab und nennt die fehlende Angabe. Für Autopiloten bleibt es, wie es ist. Bestehende Abos ohne Filter gelten bis zu ihrem Ende weiter. Prüfung: critical · Unit-Test je Ereignis.
- 27.12.2026, Umsetzung: Erster Teil gebaut, nur neue Commits in einem Branch und die Pflichtangaben.
  - **Ereignis:** `pull-requests.branch-pushed` mit `branch`, `change` (`pushed`, `rewritten`, `deleted`), `from`, `to` und `commits`. Ein gelöschter Branch beendet das Abo, die Weckung sagt es.
  - **Pflichtangabe:** Ohne ganzen Wert antwortet `chat_subscribe` `needs-branch`, `needs-branch-or-checkout` oder `needs-number-or-branch` und legt nichts an. Bestehende Abos ohne Filter gelten weiter.
  - **Autopiloten:** Ein Auslöser auf das neue Ereignis braucht ebenfalls einen Branch, sonst lässt er sich nicht einschalten. An `git.head-moved` und `commit-pushed` ändert sich für sie nichts. Ein Workflow mit Agent auf dieses Ereignis gilt als möglicher Kreis, wie bei anderen Ereignissen.
  - **Doppeltes:** Der Chat merkt sich die letzten 50 gesehenen Commits. Meldet ein anderes der drei Ereignisse denselben, weckt es nicht.
  - **Eigenes:** Eigener Push, `gh pr merge` und `gh pr update-branch` wecken nicht. Der Merge braucht dafür die Meldung des Merges im selben Lesen.
  - **Takt:** Ein neues Abo liest sofort einmal, danach im eingestellten Abstand (ab Werk 5 Minuten).
  - **Verbrauch, an GitHub gemessen:** ein Punkt je Lesen für alle abonnierten Branches zusammen, dazu einer je Branch, der sich bewegte. Bei 5 Minuten Abstand sind das 12 Punkte je Stunde von 5000. Hört sonst nichts auf Pull Requests, liest Minimap auch deren Liste mit. Ohne Abo entsteht keine Anfrage.
  - **Echt geprüft, nur lesend:** drei neue Commits, überschriebener Verlauf, fehlender Branch und ein alter Commit, den GitHub nicht kennt.
  - Die Kriterien hake ich nach grüner CI an, soweit sie nur diesen Teil betreffen. Der Rest von Stufe 1 und Stufe 2 folgt nach 85.
- 27.12.2026, Umsetzung: Rest von Stufe 1 gebaut, örtlich geprüft: `pull-requests.closed` (ohne Merge), `converted-to-draft`, `check-failed` und `label-removed`. Alle vier liest Minimap schon heute mit, es entsteht keine weitere Anfrage.
  - **Erste rote Prüfung:** meldet sich je Commit einmal und nur, solange andere noch laufen. Sind beim Lesen schon alle beendet, kommt nur „Prüfungen beendet“. Abgebrochene und übersprungene Prüfungen zählen nicht als rot. Bei 5 Minuten Abstand kommt sie also bis zu 5 Minuten später.
  - **Label:** Entfernt und zwischen zwei Lesungen neu gesetzt meldet nur „Label gesetzt“, wie bisher.
  - **Eigenes:** `gh pr close`, `gh pr ready --undo` und `gh pr edit` des Chats wecken ihn nicht; eine rote Prüfung nach dem eigenen Push schon.
- 27.12.2026, Umsetzung: Stufe 2 gebaut, örtlich geprüft: `pull-requests.conflict-changed` (`arisen`, `resolved`), `comment-added` und `review-requested`.
  - **Konflikt:** Solange GitHub „unbekannt“ meldet, gilt der vorige Stand weiter, es entsteht kein Ereignis.
  - **Kommentar:** auch Anmerkungen im Code. Text und Person liest Minimap nicht für das Ereignis; es nennt nur `writer` oder `outsider`. Bots und alle, deren Schreibrecht GitHub nicht bestätigt, gelten als `outsider`. Hat das eigene Konto selbst kein Schreibrecht, sagt GitHub nichts über andere, dann gelten alle so.
  - **Fremde:** Ohne `author: "outsider"` im Filter zählen nur Kommentare von jemandem mit Schreibrecht. Für Fremde fragt der Chat ein eigenes Mal, auch wenn er schon abonnieren darf. Ein Autopilot mit diesem Filter ist ungültig und lässt sich weder veröffentlichen noch einschalten.
  - **Eigenes:** `gh pr comment` und `gh pr review` des Chats wecken ihn nicht; jeder eigene Kommentar erklärt genau einen.
  - **Verbrauch, an GitHub gemessen** (28 offene Pull Requests, 27.12.2026): 6 statt 4 Punkte je Lesen, bei 5 Minuten Abstand 24 Punkte je Stunde mehr, von 5000. Dazu ein Punkt je Lesen mit neuen Kommentaren von Mitwirkenden. Ohne Abo und ohne Autopilot entsteht keine Anfrage.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `845a6fc5f4` (https://github.com/MichaelKayos/Minimap/actions/runs/52047347723). Stufe 1 und 2 sind damit vollständig, alle Kriterien durch Unit-Tests und die Messungen oben belegt. Stufe 3 (neue Version oder neuer Tag) ist nicht gebaut, wie vereinbart.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
