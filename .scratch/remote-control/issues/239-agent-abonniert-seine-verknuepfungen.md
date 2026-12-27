---
stage: verify
---

# 239: Ein Agent abonniert die Ereignisse seiner Verknüpfungen

**What to build:** Ein Agent abonniert mit einem Aufruf die relevanten Ereignisse dessen, womit seine Session verknüpft ist, statt jedes Ereignis mit Nummer oder Branch einzeln zu nennen.

**Type:** task

**Blocked by:** 238, 236

**Status:** ready-for-agent

Meldung: FB-043 · Verwandt: 138 (Ereignisse abonnieren), 236 (mehr Ereignisse, Filter Pflicht), 238 (Session verknüpfen), 233 (Ereignis im Verlauf), 235 (Freigaben)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: Agenten sollen „auf relevante ereignisse ihrer verknüpfungen subscriben können“. Kurz davor zu 236: Ohne Filter würde ein Agent „ständig und bei allem geweckt werden“.

**Nutzen:** Der Agent erfährt, was seine Arbeit betrifft, und nichts anderes. Die Verknüpfung ist der Filter.

## Befund

**Belegt** (Katalog der laufenden App und 138 gelesen):

- Ein Abo nennt heute ein Ereignis mit Filter oder eine Datei. Auf eine Verknüpfung kann es sich nicht beziehen.
- Höchstens 10 Abos je Chat. Ein Pull Request allein hat heute sechs Ereignisse.
- Tickets haben Ereignisse (angelegt, verschoben, geändert, Review), Worktrees ebenso (dazu, entfernt). Für Epics, Features und Arbeitsstände steht keines im Katalog.

## Vorschlag: was als relevant gilt

| Verknüpft mit | Weckt bei |
| --- | --- |
| Pull Request | Prüfungen fertig, erste rote Prüfung, Review, Konflikt, Kommentar, gemergt, geschlossen |
| Branch | neue Commits |
| Worktree | Branch gewechselt, Konflikt, entfernt |
| Ticket | Spalte gewechselt, Review geändert, Inhalt geändert |
| Feature, Epic | Ticket darin angelegt oder verschoben, alle Tickets fertig |
| Arbeitsstand | Inhalt von anderen geändert, Freigabe entzogen |
| Repository | nichts von selbst; der Agent wählt Ereignis und Branch |

## Abnahmekriterien

- [x] Ein Aufruf abonniert die relevanten Ereignisse einer Verknüpfung oder aller. Der Agent kann die Auswahl je Verknüpfung einschränken.
  - Prüfung: standard · Unit-Test
- [x] Geweckt wird nur für das verknüpfte Ziel, nie für andere Tickets, Branches oder Pull Requests.
  - Prüfung: critical · Unit-Test je Art
- [x] Ohne Abo weckt eine Verknüpfung nicht. Verknüpfen allein ist keine Zustimmung zum Wecken.
  - Prüfung: critical · Unit-Test
- [x] Die Erlaubnis bleibt die aus 138, einmal je Chat. Die Rückfrage nennt die verknüpften Ziele und in verständlichen Worten, was wecken wird. Kommt später ein Ziel dazu, sieht es der Mensch in der Liste der Abos.
  - Prüfung: critical · Unit-Test
- [x] Wird eine Verknüpfung gelöst, enden ihre Ereignisse sofort. Kommt eine dazu, gilt das Abo auf „alle“ auch für sie.
  - Prüfung: critical · Unit-Test
- [x] Ist das Ziel erledigt, etwa der Pull Request gemergt oder das Worktree entfernt, kommt diese letzte Weckung, danach endet das Abo dafür.
  - Prüfung: critical · Unit-Test
- [x] Ein Vorgang, der mehrere Verknüpfungen betrifft, etwa ein Commit im Branch des verknüpften Pull Requests, weckt einmal.
  - Prüfung: critical · Unit-Test
- [x] Das Abo einer Verknüpfung zählt als eines der 10. Die Grenzen für Weckungen aus 138 gelten unverändert, und was der Chat selbst auslöst, weckt ihn nicht.
  - Prüfung: critical · Unit-Test
- [x] Ereignisse eines anderen Repositorys kommen nur an, wenn der Mensch dieses Projekt in der Rückfrage gesehen und erlaubt hat.
  - Prüfung: critical · Unit-Test
- [x] Der Katalog kennt Ereignisse für Feature, Epic und Arbeitsstand, mit einem verständlichen Satz auf Deutsch und Englisch. Weckungen enthalten keine Titel oder Inhalte (138).
  - Prüfung: critical · Unit-Test
- [ ] Die Abfragen bei GitHub steigen nur für verknüpfte und abonnierte Ziele. Der Mehrverbrauch ist gemessen und steht in den Comments.
  - Prüfung: critical · Unit-Test und Messung

## Comments

- 27.12.2026, Feedback: Annahmen: Verknüpfungen wecken erst nach einem Abo, nicht von selbst. Welche Ereignisse „relevant“ sind, hat der Nutzer nicht genannt; die Tabelle ist ein Vorschlag. Pull Request und Branch zuerst, dann Ticket und Worktree, dann die neuen Ereignisse für Feature, Epic und Arbeitsstand.
- 27.12.2026, Projektleitung: Angenommen, nach 238, zuerst Pull Request und Branch, dann Ticket und Worktree. Feature, Epic und Arbeitsstand danach als eigener Push.
- 27.12.2026, Umsetzung: **Pull Request und Branch gebaut**, örtlich auf `halt/239`, noch nicht gepusht (Vorgabe: erst #384 grün).
  - Der Weg ist `chat_subscribe` mit `links`: `"all"` oder eine Verknüpfung, dazu `only` für eine Auswahl. Ein eigenes Abo auf eine Verknüpfung geht „alle“ vor, sonst wäre seine Auswahl wirkungslos.
  - Gelöstes weckt nie: Vor jeder Weckung liest Minimap die Verknüpfungen neu und verwirft auch, was schon wartete. Was jemand am Rechner verknüpft, meldet kein Ereignis; „alle“ nimmt es innerhalb einer Minute auf.
  - Verschwindet nach dem Merge der Branch, ist das keine eigene Meldung.
  - Verknüpfen lässt sich nur im eigenen Projekt. Ereignisse eines anderen Projekts kommen nicht an; die Rückfrage dafür gibt es also nicht.
  - **Verbrauch:** nicht neu gemessen. Es sind dieselben Abfragen wie in 236, nur für gehörte Ziele (Test in `events.test.ts`). Die Messung an GitHub steht noch aus.
  - **Ticket und Worktree** sind ebenso gebaut. Ein Ticket weckt bei Spaltenwechsel, Änderung und Review, ein Worktree bei Branchwechsel und Entfernen.
  - **Abweichung vom Vorschlag:** Einen Konflikt in einem verknüpften Worktree kann heute nichts melden. Der Katalog kennt den Zustand nur für den Hauptordner; für Worktrees bräuchte es dort ein `git status` je Worktree bei jedem Blick. Nicht gebaut, bitte entscheiden.
  - Feature, Epic und Arbeitsstand sind gebaut und kommen als eigener Push. Neue Ereignisse: `feature.completed`, `epic.completed`, `work-context.changed`, `work-context.access-revoked`; `ticket.created` und `ticket.moved` nennen Feature und Epic. Titel und Inhalte stehen in keinem davon. Ein bloßer Vorschlag eines Agenten weckt nicht, erst seine Annahme. Als Entzug zählt auch ein Abschnitt, den der Nutzer privat stellt; das Aufräumen nach einer beendeten Session zählt nicht. Grenze: Eine Änderung zählt für die Chats des Ordners, in dem sie geschah, nicht für Chats in einer anderen Arbeitskopie desselben Projekts.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 belegt. Offen: 11: Messung des Verbrauchs bei GitHub. Ein Konflikt in einem verknüpften Worktree wird nicht gemeldet; dazu steht die Frage oben.
