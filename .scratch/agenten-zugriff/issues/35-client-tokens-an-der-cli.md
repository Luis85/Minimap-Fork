# 35: Client-Tokens an der CLI erteilen, auflisten und widerrufen

**What to build:** `minimap token create`, `minimap token list` und `minimap token revoke` verwalten die benannten Client-Tokens ohne Fenster, auf demselben Bestand wie die Oberfläche; damit bekommt ein fremder Aufrufer von einem Kern ohne Fenster eine Antwort mit `ok: true`.

**Type:** task

**Blocked by:** 25, 32, 34

**Status:** needs-info — wartet auf die Entscheidung zu `--level`, siehe „Offen“

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 13

**Anforderungen:** A4, A11

Baut auf PR #351 auf (E12). Ersetzt für den Kern ohne Fenster die Regel aus [15](15-aufrufer-und-token-je-session.md), Kriterium 4 („nie still aus der CLI“); der ADR aus 31 hält das fest.

**Offen:** Eine Stufe hängt heute nicht am Token, sondern an einer Erteilung im Register des Zugriffs mit Frist (`15m`, `1h`, bis zum Ende der App; `src/shared/agent-api/access.ts`), und das Register lebt nur, solange der Kern läuft. Der Plan (E13) sagt nicht, was `--level` erteilt. Zwei Wege:

- (a) `--level` legt neben dem Token eine Erteilung bis zum Ende des Kerns an. Nach einem Neustart erteilt der Nutzer sie am Terminal neu (eigener Befehl). Das Rechtemodell bleibt, wie es ist.
- (b) Die Stufe wird mit dem Token gespeichert und gilt, bis das Token widerrufen ist. Das ist eine neue Art dauerhafter Erteilung.

Dazu gehört: wie eine offene Anfrage (`access-pending`) beantwortet wird, wenn kein Fenster offen ist. Ebenfalls offen: ob auch stdout ein Terminal sein muss; dann ginge `$(minimap token create …)` nicht. Die Kriterien verlangen es nur für stdin.

## Abnahmekriterien

- [ ] `minimap token create --folder <Ordner> --name <Name>` gibt das Token genau einmal auf stdout aus. Der Kern speichert nur den Hash, im selben Bestand wie die Tokens aus dem Fenster; die Liste im Fenster zeigt das neue Token mit Name und Ordner. Ein Aufruf mit dem Token ergibt den Aufrufer `external` für diesen Ordner.
  - Prüfung: critical · Test: Token aus der CLI im Bestand des Fensters, Klartext nirgends gespeichert; von Hand: Liste im Fenster · manual
- [ ] `minimap token list` zeigt Name, Ordner und das gekürzte Token, nie das ganze; `minimap token revoke` beendet ein Token, und ein Aufruf damit wird danach abgewiesen wie nach dem Widerruf im Fenster.
  - Prüfung: critical · Test: widerrufenes Token abgewiesen; Ausgaben ohne ganzes Token · manual
- [ ] Die drei Befehle verweigern mit einem geschlossenen Grund, bevor sie den Kern fragen, wenn stdin kein interaktives Terminal ist oder wenn in der Umgebung `MINIMAP_AGENT_TOKEN` liegt.
  - Prüfung: critical · Test der CLI mit und ohne Terminal und mit Token je Session; der Kern bekommt in beiden Fällen keine Frage · manual
- [ ] Die Verwaltung der Tokens geht nicht als Operation durch das Tor. Der Kern nimmt sie nur über die lokale Tür an, die nur der Benutzer des Systems erreicht, nie über stdio-MCP oder HTTP. Ticket und ADR behaupten nicht mehr: Die Prüfung auf Terminal und Token je Session läuft im Programm der CLI, der Kern kann sie nicht nachprüfen.
  - Prüfung: critical · Test: dieselbe Anfrage über HTTP und stdio-MCP abgewiesen; Review der Rechte an Pipe oder Socket je System · manual
- [ ] `--level see|control` erteilt die Stufe nach der Entscheidung unter „Offen“; die Vorgabe ist `see`.
  - Prüfung: critical · Test je Stufe: Operation über der Stufe abgewiesen, Operation in der Stufe erlaubt · manual
- [ ] Durchstich ohne Fenster: `minimap serve`, dann `minimap token create` mit Stufe `see`, dann `minimap core status --json` mit dem Token antwortet `ok: true`, ohne dass je ein Fenster offen war.
  - Prüfung: critical · E2E der ganzen Folge gegen ein eigenes Profil · manual
- [ ] Kein Token erscheint in Protokoll, Überwachung oder der Datei der Tür, nur gekürzt.
  - Prüfung: standard · Test der Ausgaben · manual

## Comments
