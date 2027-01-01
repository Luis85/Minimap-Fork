# 366: Der Server läuft als Dienst, startet neu und holt Updates

**What to build:** Der Nutzer arbeitet dauerhaft über den Server ohne Fenster. Er startet mit dem Rechner, kommt nach einem Absturz wieder und spielt geprüfte Stände selbst ein, wie es der Dienst der App tut.

**Type:** task

**Blocked by:** 510

**Status:** ready-for-agent

Verwandt: 148 (Dauerbetrieb, Geräte verwalten), 149 und 331 (Dienst der App), 142 (`app.updated`), 365 (Wecken am Server)

Plan: [Remote Control per CLI](../specs/cli-server.md)

## Anlass

Der Nutzer hat die App am 28.12.2026 beendet und arbeitet über den Server. „deine probleme müssen auch gefixed werden“ (29.12.2026), zur Liste der Projektleitung: Wecken, Neustart, Updates.

## Befund

**Gesehen am laufenden Rechner, 29.12.2026, 0:03 Uhr:**

- `minimap-server` ist eine vorübergehende Unit ohne Neustart; nach dem Neustart des Rechners ist sie weg. `minimap-app` ist weiter eingeschaltet und käme dann zurück.
- Der Server läuft aus einem Arbeitsordner (`fix/hauptthread-protokoll`), nicht aus einem eigenen.
- Er meldete `app.updated` auf `eeb3e00546`, der Bau ist aber der von `66a20eadcc`. `standNow` in `src/main/app/app-stand.ts` liest den Kopf des Ordners, nicht den Stand, aus dem gebaut wurde.
- Befehle für Geräte und Rechte nimmt der Server über eine Datei an, in die jeder Prozess des Nutzers schreiben kann, also auch ein Agent.

## Abnahmekriterien

- [ ] Der Dienst startet mit dem Rechner und nach einem Absturz von selbst; gekoppelte Geräte und ihre Rechte bleiben.
  - Prüfung: critical · Prozess beenden, danach vom Handy weiterarbeiten · manual
- [ ] App und Server laufen nie gleichzeitig mit demselben Profil. Wer von beiden mit dem Rechner startet, ist eingestellt und lässt sich zurückstellen.
  - Prüfung: critical · Start des einen bei laufendem anderen · manual
- [ ] Er holt jeden grünen Stand des eingestellten Branches, wenn kein Chat arbeitet, und kehrt zum vorigen zurück, wenn der neue nicht startet.
  - Prüfung: critical · Tests wie beim Dienst der App · standard
- [ ] `app.updated` und die angezeigte Version nennen den Stand, aus dem gebaut wurde.
  - Prüfung: standard · Test mit Kopf und Bau auf verschiedenen Ständen · standard
- [ ] Der Dienst hat eine Speichergrenze, die den Rechner schützt.
  - Prüfung: standard · Einstellung der Unit · manual
- [ ] Geräte, Rechte und Entfernen gehen nach den Kriterien von 148, und kein Agent kann diesen Weg benutzen.
  - Prüfung: critical · Aufruf aus einer Session wird abgewiesen · manual
- [ ] Auch der direkte Start des Programms der App mit einer eigenen Leitung (`serve --serve-remote --serve-pair` über Pipes) koppelt kein Gerät und gibt keine Rechte ohne die Bestätigung außerhalb des Terminals.
  - Prüfung: critical · Test mit dem Kern und einer nachgebildeten Leitung, ohne Token in der Umgebung · standard
- [ ] Ein Chat am Server kann abzweigen, Berichte erbitten und Verknüpfungen setzen wie in der App; was ohne Fenster nicht geht, nennt den Grund.
  - Prüfung: standard · Test je Operation am Server (`chat.branch`, `chat.request-pages`, `chat.links`) · standard

## Comments

- 29.12.2026, Projektleitung: Angelegt und freigegeben, als Erstes nach dem Merge von #372, vor 0.1.0. Bis dahin bleibt der Server, wie er ist; neue Stände spielt der Chat „Remote Control Neustart nach Absturz“ mit dem Nutzer ein. Das Einrichten auf dem Rechner braucht ein eigenes Ja des Nutzers.
- 29.12.2026, Umsetzung: Kriterium zum direkten Start aufgenommen (P2 der Cloud zu 369). Bis dahin lehnt der Kern nur ab, wenn das Token einer Minimap-Session in seiner Umgebung liegt.
- 29.12.2026, Projektleitung: Fund der Cloud, nur gelesen: `serve` ohne `--remote` nimmt Antworten auf Zugriffsanfragen auch über eine Pipe an (`serve-core.ts:265`), ohne Prüfung auf das Session-Token. Bitte hier mit lösen.
- 01.01.2027, Product Manager: #372 ist in `main`. Neu davor: 510, weil dort der Start im Hintergrund entsteht. 511 folgt danach, sein letztes Kriterium braucht den Dienst aus diesem Ticket.
