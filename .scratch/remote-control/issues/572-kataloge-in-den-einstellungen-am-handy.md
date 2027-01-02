# 572: Operationen und Ereignisse am Handy nachlesen

**What to build:** In den Einstellungen am Handy führen zwei Links zu lesbaren, durchsuchbaren Ansichten: was Agenten mit Minimap tun können (Operationen) und welche Ereignisse es gibt.

**Type:** task

**Status:** needs-triage

**Blocked by:** agenten-zugriff/79

Verwandt: agenten-zugriff/79 (Eventkatalog), agent-experience/03 (knappe Suche), agenten-zugriff/84 (`session.ended` kommt nicht an)

## Anlass

Wunsch des Nutzers, aufgenommen von codex-2 am 02.01.2027: nach Aufnahme des Eventkatalogs in `main` zwei Links zum Selbststudium in den Einstellungen von Remote Control am Handy. Gemeint sind der Operationskatalog und der Ereigniskatalog der Agenten.

**Nutzen:** Der Nutzer versteht unterwegs, was seine Agenten in Minimap dürfen und worauf sie reagieren können.

## Grenzen

- Nur lesen: nichts ausführen, nichts abonnieren, keine Daten aus Sessions.
- Beide Ansichten entstehen aus den vorhandenen Definitionen (`catalog.list`, `catalog.describe`, `events.list`, `events.describe`), nicht aus einer zweiten Liste.
- Vor dem Bau gibt es einen abgenommenen Entwurf oder das Wort des Nutzers, dass keiner nötig ist.

## Abnahmekriterien

- [ ] Die Einstellungen am Handy zeigen zwei Links; jeder öffnet eine Ansicht, aus der man zurückkommt, ohne die Einstellungen neu zu suchen.
  - Prüfung: standard · Komponententest · Bild bei 390 und 320 px
- [ ] Jede Operation und jedes Ereignis aus den Definitionen steht genau einmal da, mit Satz und nötigem Recht beziehungsweise Gruppe und Bereich.
  - Prüfung: critical · Test gegen die Definitionen
- [ ] Eine Suche grenzt beide Ansichten ein; ohne Treffer steht das als Satz da.
  - Prüfung: standard · Komponententest
- [ ] Keine der Ansichten kann etwas ausführen oder abonnieren, und ein Gerät ohne Recht sieht nicht mehr als heute.
  - Prüfung: critical · Test mit einem Gerät je Recht
- [ ] Alle Texte kommen auf Deutsch und Englisch aus dem Katalog.
  - Prüfung: standard · Regeltest

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. codex-2 bereitet vor; Bau erst nach Fork #30 und #45.
