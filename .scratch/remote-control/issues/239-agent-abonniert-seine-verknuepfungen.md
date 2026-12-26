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

- [ ] Ein Aufruf abonniert die relevanten Ereignisse einer Verknüpfung oder aller. Der Agent kann die Auswahl je Verknüpfung einschränken.
  - Prüfung: standard · Unit-Test
- [ ] Geweckt wird nur für das verknüpfte Ziel, nie für andere Tickets, Branches oder Pull Requests.
  - Prüfung: critical · Unit-Test je Art
- [ ] Ohne Abo weckt eine Verknüpfung nicht. Verknüpfen allein ist keine Zustimmung zum Wecken.
  - Prüfung: critical · Unit-Test
- [ ] Die Erlaubnis bleibt die aus 138, einmal je Chat. Die Rückfrage nennt die verknüpften Ziele und in verständlichen Worten, was wecken wird. Kommt später ein Ziel dazu, sieht es der Mensch in der Liste der Abos.
  - Prüfung: critical · Unit-Test
- [ ] Wird eine Verknüpfung gelöst, enden ihre Ereignisse sofort. Kommt eine dazu, gilt das Abo auf „alle“ auch für sie.
  - Prüfung: critical · Unit-Test
- [ ] Ist das Ziel erledigt, etwa der Pull Request gemergt oder das Worktree entfernt, kommt diese letzte Weckung, danach endet das Abo dafür.
  - Prüfung: critical · Unit-Test
- [ ] Ein Vorgang, der mehrere Verknüpfungen betrifft, etwa ein Commit im Branch des verknüpften Pull Requests, weckt einmal.
  - Prüfung: critical · Unit-Test
- [ ] Das Abo einer Verknüpfung zählt als eines der 10. Die Grenzen für Weckungen aus 138 gelten unverändert, und was der Chat selbst auslöst, weckt ihn nicht.
  - Prüfung: critical · Unit-Test
- [ ] Ereignisse eines anderen Repositorys kommen nur an, wenn der Mensch dieses Projekt in der Rückfrage gesehen und erlaubt hat.
  - Prüfung: critical · Unit-Test
- [ ] Der Katalog kennt Ereignisse für Feature, Epic und Arbeitsstand, mit einem verständlichen Satz auf Deutsch und Englisch. Weckungen enthalten keine Titel oder Inhalte (138).
  - Prüfung: critical · Unit-Test
- [ ] Die Abfragen bei GitHub steigen nur für verknüpfte und abonnierte Ziele. Der Mehrverbrauch ist gemessen und steht in den Comments.
  - Prüfung: critical · Unit-Test und Messung

## Comments

- 27.12.2026, Feedback: Annahmen: Verknüpfungen wecken erst nach einem Abo, nicht von selbst. Welche Ereignisse „relevant“ sind, hat der Nutzer nicht genannt; die Tabelle ist ein Vorschlag. Pull Request und Branch zuerst, dann Ticket und Worktree, dann die neuen Ereignisse für Feature, Epic und Arbeitsstand.
- 27.12.2026, Projektleitung: Angenommen, nach 238, zuerst Pull Request und Branch, dann Ticket und Worktree. Feature, Epic und Arbeitsstand danach als eigener Push.
