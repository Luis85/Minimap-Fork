# 95: `sessions.processes` und `sessions.showTerminal`: Prozessbäume lesen, ein Terminal zeigen

**What to build:** Der Systemmonitor liest Prozessbäume und Ort der Terminals heute über `core.terminals` und holt für „Zeigen“ das Fenster eines Terminals selbst nach vorn. Daraus werden zwei Operationen des Session-Kerns; die zweite Probe der Host-Dienste ruft sie als Erste (E218).

**Type:** task

**Blocked by:** 69, 77, agenten-zugriff/44, agenten-zugriff/48, agenten-zugriff/54

**Status:** needs-info — der Entwurf hat die dritte Prüfung nicht bestanden (kein P0, drei P1); offen sind Entscheidungen des Nutzers

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 80, 137, 146, 217, 218

**Anforderungen:** A10, A23

Lücke L3 in Abschnitt 9 der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md), Teil „lesen und zeigen“. Belege am Code: `terminalTreesOf` in `src/main/terminal/terminal-trees.ts:57` (je Terminal `terminalId`, `kind`, `owner`, `label`, `processes`), `terminalToShowOf` dort ab Zeile 73 (`owner` und `target`), gerufen in `src/main/system-monitor/measure.ts:58-59` und `src/main/system-monitor/monitor.ts:131`. „Zeigen“ meldet heute `terminal.show` oder `shell.show` an die Seite des Terminals (`monitor.ts:135-136`); `publish` braucht dafür die Verbindung der Seite (`src/main/page/publish.ts:7-14`), ein `PageRef` trägt nur ihre Kennung. Darum zieht das Zeigen in den Kern, wo `terminal.focusElsewhere` dasselbe für eine Session schon tut (`src/main/ipc/routes/terminal-focus.ts:86`). Der Eintrag `monitor.show` des Fenstervertrags bleibt fensterprivat ([Einordnung der übrigen Bereiche](../../architecture/research/einordnung/c-uebrige.md)); sein Handler ruft die Operation. Die Kennungen sind Vorschläge nach E146. Nicht geprüft: welche Befehlszeilen die Prozessbäume heute tragen. Es braucht sie erweiterungen/95.

## Abnahmekriterien

- [ ] `sessions.processes` liest je Terminal Kennung, Art, Beschriftung, Prozessbaum und die Seite, der es gehört, als `PageRef`; lesend, Stufe `see`. Sie ist kein Strom: Der Systemmonitor ruft sie je Takt.
  - Prüfung: standard · Test mit zwei Terminals in zwei Fenstern; Test je Art: Session, Shell, Start-Terminal · manual
- [ ] `sessions.processes` ist profilweit (E80): Dem Besitzer und einer Kern-Erweiterung, die als `plugin` ohne Umgebung ruft, nennt sie die Terminals aller Fenster (E217). Einem Aufrufer mit Zugriffen je Ordner nennt sie nur die Terminals der Ordner, in denen er `see` hat, wie die profilweiten Operationen in app-rahmen/126. Ob ein Agent Prozessbäume mit Befehlszeilen sehen soll, ist Vorschlag V13 der Einordnung; lehnt der Nutzer ihn ab, weist das Tor jeden anderen Aufrufer als `owner` und eine Kern-Erweiterung ab.
  - Prüfung: critical · Test je Art von Aufrufer: `owner` ohne Umgebung, `plugin` ohne Umgebung, `minimap-agent` mit Zugriff auf einen von zwei Ordnern · manual
- [ ] `sessions.showTerminal` holt das Fenster eines Terminals nach vorn, auch aus dem Tray, und zeigt dort das Feld seiner Session oder Shell; bei einem Start-Terminal kommt nur das Fenster nach vorn. Ist das Terminal nicht mehr offen, antwortet sie mit einem geschlossenen Grund und ändert nichts. Sie ist profilweit und trägt das Merkmal „nur der Mensch“ (A23): Fokus bleibt Sache des Fensters (A2; Vorschlag V14 der Einordnung).
  - Prüfung: critical · Test je Art: Session, Shell, Start-Terminal, geschlossenes Terminal, Fenster im Tray; Test je Art von Aufrufer · manual
- [ ] Beide Operationen stehen im Katalog. Die Antwort von `sessions.processes` trägt kein Objekt von Electron und keinen Zugriff auf die PTY.
  - Prüfung: standard · Test: `catalog.list` nennt sie; Typtest der Antwort · manual

## Comments
