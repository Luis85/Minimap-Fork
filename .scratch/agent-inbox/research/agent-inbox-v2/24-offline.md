# 24 · Herkunft beim Offline-Abgleich

Entscheidung am 12.12.2026 für [24](../../issues/24-v2-offline-herkunft-unterscheiden.md), [Q64, Q167 und Q186](../../specs/agent-inbox-v2.md) und den [Vertrag](../../specs/inbox-v2-vertrag.md).

## Entscheidung für 28

Der letzte vollständige Abgleich gehört zur bestätigten Inbox. Er enthält Branch, HEAD, bereits erfasste Nachrichten-IDs mit Inhaltshash sowie getrennte Belege für ausstehende MCP-Publikationen. Der Koordinator bindet Belege an Stamm, Branch, Nachrichten-ID, Absender und Hash der veröffentlichten Bytes. Eine Angabe im Markdown darf diesen Nachweis nie ersetzen. Erst nach vollständiger Prüfung den Abgleichpunkt samt vorgemerkten Entscheidungen dauerhaft fortschreiben.

1. Ohne gültigen Abgleichpunkt, beim Wechsel des Stamms oder des Branches die Dateien als Historie erfassen. Bereits verzeichnete Aufträge separat abgleichen. Dateisichtung allein löst sie nie erneut aus.
2. Bekannte ID mit gleichem Hash überspringen. Abweichenden Hash als Konflikt behandeln. Bei ausstehendem MCP-Beleg zusätzlich Absender und Zuordnung prüfen. Ein passender Beleg belegt die Publikation. Vor Ausführung bleiben Widerruf, Aktivierungsrecht, Kettenwurzel, Anspruch und Kapazität zu prüfen.
3. Ohne Beleg Git-verfolgte Dateien als Historie behandeln. Unklare Änderungen erfordern eine Bestätigung. Lokale Dateien unter der Richtlinie „Nur verifizierte Agenten“ bleiben lesbar. Neue unverfolgte Dateien im unveränderten Kontext sind standardmäßig zu bestätigen. Nur bei explizitem Dateivertrauen kommen sie unmittelbar als lokale Kandidaten infrage. Die lokale Zuschreibung bleibt sichtbar.

## Reproduktion

Nach Installation der Projektabhängigkeiten im Stamm ausführen.

~~~sh
node --test .scratch/agent-inbox/research/agent-inbox-v2/24-offline.mjs
~~~

[Versuch](24-offline.mjs) auf Windows x64, Build 26300, Node 24.20.0 und Git 2.48.1.windows.1. Ein Test bestanden. Das temporäre Repository hat zwei Branches. Die Probe schreibt zwei neue Dateien bei geschlossen gedachter Desktop-App. Eine davon erhält einen simulierten lokalen Beleg. Eine dritte kommt durch einen echten Branchwechsel hinzu. Alle drei tragen dieselbe Zeit im Header und exakt dieselbe gemessene mtime. Der Test gleicht diese Werte ab und entfernt anschließend das temporäre Repository.

| Versuch | Beobachtung |
|---|---|
| Unverfolgte Datei, unveränderter Kontext | Standard verlangt Bestätigung, strenger Modus erlaubt nur Lesen, Dateivertrauen ergibt lokalen Kandidaten |
| Passender lokaler Beleg | Als verifizierte Publikation erkannt |
| Beleg aus fremdem Stamm | Bestätigung erforderlich |
| Geänderter Inhalt oder Absender | Konflikt |
| Wechsel auf den Importbranch trotz Dateivertrauen | Alle drei Dateien im Dateiscan als Historie behandelt |
| Fehlender Abgleichpunkt | Alle drei Dateien als Historie behandelt, auch die zuvor belegte |
| Fast-Forward auf dem ursprünglichen Branch | Verfolgte Importdatei bleibt Historie. Unbelegte lokale Datei verlangt Bestätigung. Passender lokaler Beleg bleibt separat prüfbar |
| Erneute Sichtung derselben ID nach Erfassung | Übersprungen. Bei verändertem Hash Konflikt |

## Grenzen

Die Probe prüft die Einstufung vor einer möglichen Ausführung. Sie startet keine Agenten. Abgleichpunkt und Belege sind kontrollierte Ersatzdaten im Speicher. Dauerhafte Transaktionen, Abbruch beim Schreiben, Mehrfachzustellung, Ausfall von Git und der konkrete Nachweis der Freigabe bleiben Integrationstests. Bei ausgefallenem Git oder unbekannter Zuordnung ist die Herkunft unklar. Ein unveränderter HEAD und ein fehlender Indexeintrag beweisen keine lokale Autorschaft. Eine hineinkopierte Datei kann von einer direkt geschriebenen Datei ununterscheidbar sein. Darum erfordert die Automatik für diesen Fall eine bewusste Vertrauensentscheidung und einen ansonsten unauffälligen Kontext.

## Quellen

- [Git symbolic-ref](https://git-scm.com/docs/git-symbolic-ref) für den symbolischen Branchbezug.
- [Git ls-files](https://git-scm.com/docs/git-ls-files) für die Zugehörigkeit zum Index über --cached.
- [Node.js fsPromises.utimes](https://nodejs.org/api/fs.html#fspromisesutimespath-atime-mtime) für die absichtlich identische Änderungszeit der drei Dateien.
