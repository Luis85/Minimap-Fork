# 104: Grenzen für das Beobachten von Ordnern und Dateien

**What to build:** Auch viele Aufrufer zugleich können mit dem Beobachten von Ordnern und Dateien weder den Explorer im Fenster verdrängen noch Wächter hinterlassen, die niemand mehr braucht.

**Type:** task

**Status:** needs-triage

Verwandt: 97 (Beobachten und Suchen, gebaut mit dem Pull Request zum Session-Dienst), 95 (Herkunft dieser Punkte)

## Befund

Aus der Prüfung von dateien/95. Nach dem Session-Dienst beobachten fremde Aufrufer schon ohne Fenster, und ein Teil gilt dort bereits (gelesen, nicht ausprobiert):

- Ein Abonnement endet beim Abmelden und wenn das Recht entzogen wird.
- Je Verbindung gibt es eine Obergrenze (`STREAMS_PER_CONNECTION` in `src/shared/agent-api/door-connection.ts`).

**Offen** ist vor allem eine Obergrenze über alle Verbindungen zusammen: Viele Verbindungen dürfen heute je für sich bis an ihre Grenze gehen.

## Abnahmekriterien

- [ ] Über alle Aufrufer zusammen gibt es eine Obergrenze für Wächter. Ist sie erreicht, kommt ein geschlossener Grund; der Explorer im Fenster behält seine.
  - Prüfung: critical · Test an der Grenze mit mehreren Verbindungen
- [ ] Endet das Signal eines Aufrufers oder verliert er sein Recht, ist auch der Wächter dahinter weg, sobald ihn niemand mehr braucht.
  - Prüfung: critical · Test je Fall
- [ ] Der Pfad ist geprüft, bevor ein Wächter entsteht. Mit `..` oder einem Verweis nach draußen entsteht keiner.
  - Prüfung: critical · Test je Fall

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Vor dem Bau am gemergten Stand prüfen, was davon schon belegt ist.
