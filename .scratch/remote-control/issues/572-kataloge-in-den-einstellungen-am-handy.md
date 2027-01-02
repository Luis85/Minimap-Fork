# 572: Operationen und Ereignisse am Handy nachlesen

**What to build:** In den Einstellungen am Handy führen zwei Links zu lesbaren, durchsuchbaren Ansichten: was Agenten mit Minimap tun können (Operationen) und welche Ereignisse es gibt.

**Type:** task

**Status:** needs-triage

**Blocked by:** agenten-zugriff/79

Verwandt: agenten-zugriff/79 (Eventkatalog), agent-experience/03 (knappe Suche), agenten-zugriff/84 (`session.ended` kommt nicht an), agenten-zugriff/81 (verknüpft Operationen und Ereignisse), 565 (Repositorys in denselben Einstellungen)

## Anlass

Der Nutzer am 02.01.2027, aufgenommen von codex-2: „Sobald der neue Eventkatalog für Agenten auf Main ist möchte ich dem User im remote control mobile beide Kataloge zum selbststudium zur verfügung stellen. In den Settings sollen links zu den Katalogen sein.“ Gemeint sind der Operationskatalog und der Ereigniskatalog der Agenten.

**Nutzen:** Der Nutzer versteht unterwegs, was seine Agenten in Minimap dürfen und worauf sie reagieren können.

## Grenzen

- Nur lesen: nichts ausführen, nichts abonnieren, keine Daten aus Sessions.
- Beide Ansichten entstehen aus den vorhandenen Definitionen (`catalog.list`, `catalog.describe`, `events.list`, `events.describe`), nicht aus einer zweiten Liste.
- Vor dem Bau gibt es einen abgenommenen Entwurf oder das Wort des Nutzers, dass keiner nötig ist.

## Abnahmekriterien

- [ ] Die Einstellungen am Handy zeigen zwei Einträge, „Operationen“ und „Ereignisse“, je mit einem Satz, wozu er gut ist; jeder öffnet eine Ansicht, aus der man zurückkommt, ohne die Einstellungen neu zu suchen.
  - Prüfung: standard · Komponententest · Bild bei 390 und 320 px
- [ ] Jede Operation und jedes Ereignis aus den Definitionen steht genau einmal da, mit Zweck und Angaben; bei einer Operation auch die nötige Rechtestufe als Wort, mit einem Satz, dass sie für Agenten gilt und nichts über das Recht dieses Geräts sagt, bei einem Ereignis Gruppe und Bereich.
  - Prüfung: critical · Test gegen die Definitionen
- [ ] Eine Suche nach Name und Zweck grenzt beide Ansichten ein; ohne Treffer steht das als Satz da.
  - Prüfung: standard · Komponententest
- [ ] Keine der Ansichten kann etwas ausführen, abonnieren oder ein Recht ändern, und ein Gerät ohne Recht sieht nicht mehr als heute.
  - Prüfung: critical · Test mit einem Gerät je Recht
- [ ] Alle Texte der Ansicht kommen auf Deutsch und Englisch aus dem Katalog. Liegen Beschreibungen nur in einer Sprache vor, steht das da.
  - Prüfung: standard · Regeltest

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. codex-2 bereitet vor; Bau erst nach Fork #30 und #45.
- 2027-01-02, Product Manager: Kriterien ergänzt. Rang: direkt nach Fork #30 und #45, weil der Nutzer den Zeitpunkt selbst nennt. Nicht in 0.1.0. Der Nutzer sieht den Entwurf vor dem Bau.
- 2027-01-02, codex-2: erstellt einen klickbaren Entwurf, Einstellungen → Agenten-API → zwei Kataloge.
