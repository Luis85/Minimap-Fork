# 96: Entzogenes Vertrauen wirkt sofort

**What to build:** Nimmt der Nutzer einem Ordner das Vertrauen, läuft danach kein Code seiner Erweiterungen mehr, auch nicht der schon geladene im Fenster. Entweder endet dieser Code, oder das Fenster lädt neu. Ein Wort sagt dem Nutzer, was geschieht.

**Type:** bug

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md), Entscheidung E86 · [ADR 0021](../../../docs/adr/0021-eine-plugin-api-fuer-kern-und-nutzer.md) · Vertrauensfrage: [11](11-vertrauensfrage-je-ordner.md)

## Was passiert

Der Fenster-Teil einer Erweiterung läuft nach „Vertrauen zurücknehmen“ weiter, bis das Fenster neu lädt. Er behält die Rechte des Fensters. Die Liste zeigt dabei „nicht vertraut“; dass noch Code läuft, steht nirgends.

Das wiegt schwerer, sobald das Tor nur noch vom Menschen annimmt, was ihm vorbehalten ist ([agenten-zugriff/44](../../agenten-zugriff/issues/44-was-nur-der-mensch-ausloest-abweisung-am-tor.md)). Nach E86 ist das Fenster samt der vertrauten Erweiterungen `owner`. Code ohne Vertrauen im Fenster käme dort weiter als `owner` durch.

## Was passieren sollte

Nach dem Entziehen läuft vom Ordner kein Code mehr. Der Nutzer erfährt mit einem Wort, was geschah oder was er noch tun muss. Ungespeicherte Arbeit geht dabei nicht still verloren.

## Schritte zum Nachstellen

1. Eine Erweiterung unter `.minimap/extensions/<id>/` anlegen, deren `activate` mit `setInterval` zählt und je Takt `window.minimap.accounts.list()` ruft, ohne den Timer mit `own` anzumelden.
2. Den Ordner öffnen, „Vertrauen und starten“, den Befehl der Erweiterung im Menü wählen: Das Bündel lädt, der Zähler läuft.
3. „Einstellungen“, „Erweiterungen“, „Vertrauen zurücknehmen“.
4. Den Zähler weiter lesen.

## Beobachtet

Nachgestellt am 25. Dezember 2026 am Stand 7b67d62f4 in der echten App (E2E-Build, Linux, virtuelle Anzeige, Wegwerf-Profil, Beispielprojekt Nordlicht, Anbieter als Fake). Die Probe-Erweiterung hatte einen Fenster-Teil und einen Haupt-Teil, beide mit einem Timer von 200 ms. Ein Lauf; die Probe liegt nicht im Repository.

| Lage | Timer ohne `own`, je 3 s | Aufrufe `window.minimap.accounts.list()` und `api.tickets.list()` | Timer mit `own` | Haupt-Teil |
| --- | --- | --- | --- | --- |
| Vertraut | 2 → 17 | gelingen | läuft | läuft |
| Vertrauen entzogen | 27 → 42, gut 10 s später 95 → 110 | gelingen alle | steht, `deactivate` lief | Prozess beendet |
| Danach Fenster neu geladen | kein Code mehr da | keine | keiner | bleibt beendet, die Vertrauensfrage kommt |
| Abgeschaltet statt entzogen | 26 → 41 | gelingen alle | steht, `deactivate` lief | Prozess beendet |
| Wieder eingeschaltet, ohne Neuladen | alter Timer läuft weiter, ein zweiter kommt dazu | gelingen aus beiden | nur der neue läuft | läuft in neuem Prozess |
| Datei der Erweiterung geändert, nichts bedient | läuft mit altem Code | gelingen | läuft | läuft mit altem Code |
| Datei geändert, dann Liste der Erweiterungen geöffnet | 24 → 39 | gelingen alle | steht, `deactivate` lief | Prozess beendet |

- Ein Zuhörer an `document`, den die Erweiterung ohne `own` anmeldete, zählte nach dem Abschalten den nächsten Klick noch mit.
- Die Liste zeigt „nicht vertraut“ bzw. „aus“. Ein Hinweis, dass Code weiterläuft oder dass Neuladen hilft, erschien in keiner Lage.

## Am Code gelesen

- Hauptprozess: `revokeTrust` in `src/main/ipc/plugins/user-extensions.ts` vergisst den ausgelieferten Bestand des Ordners. Die Route in `src/main/ipc/routes/user-extensions.ts` gleicht danach den Erweiterungs-Host ab; darum endet der Haupt-Teil.
- Fenster: Der Store `src/renderer/src/stores/user-extensions.ts` ruft `dispose`, wenn eine Erweiterung nicht mehr läuft. `dispose` in `src/shared/extension-api/lazy.ts` beendet, was mit `own` angemeldet ist, und ruft `deactivate`. Ein geladenes ES-Modul lässt sich so nicht entladen.
- Die API v1 einer beendeten Erweiterung antwortet weiter: `api.tickets.list()` gelang in der Probe auch nach dem Entziehen.
- Je Umgebung gibt es heute ein Fenster: `showEnvironmentWindow` in `src/main/windows/windows.ts` holt ein offenes nur nach vorn. Der Schalter (`pluginSwitches`) gilt dagegen für alle Fenster.
- `docs/erweiterungs-api.md` sagt zum Zurücknehmen, die Erweiterungen des Ordners „hören auf“. Für den Fenster-Teil stimmt das nur für Angemeldetes.

## Vor dem Bau zu entscheiden

- Endet der Code, oder lädt das Fenster neu? Ein Neuladen half in der Probe.
- Gilt dasselbe für das Abschalten und für geänderten Inhalt? Die Probe zeigt dort dieselbe Lücke. Abschalten ist kein entzogenes Vertrauen und soll bisher ohne Neustart gehen.

## Abnahmekriterien

- [ ] Nach „Vertrauen zurücknehmen“ läuft im Fenster kein Code einer Erweiterung dieses Ordners mehr: Ein Timer und ein Zuhörer ohne `own` stehen, und kein Aufruf über `window.minimap` oder die API v1 kommt mehr von ihr.
  - Prüfung: critical · E2E mit einer Probe-Erweiterung: Zähler und Aufrufe bleiben nach dem Entziehen stehen · manual
- [ ] Der Haupt-Teil endet weiter mit dem Entziehen.
  - Prüfung: standard · Dieselbe Probe: Der Prozess des Haupt-Teils endet und startet nicht wieder · manual
- [ ] Der Nutzer sieht ein Wort dazu, in beiden Sprachen aus dem Katalog. Die Liste zeigt „nicht vertraut“ erst, wenn kein Code mehr läuft, oder sie sagt daneben, dass noch welcher läuft und was ihn beendet.
  - Prüfung: review · Text in beiden Sprachen; kein Zustand, in dem Code läuft und nichts es sagt · manual
- [ ] Ungespeicherte Arbeit geht nicht still verloren: Muss das Fenster neu laden und ist etwas ungespeichert, fragt Minimap vorher. Bricht der Nutzer ab, sagt die Oberfläche, ob das Vertrauen entzogen ist und ob noch Code läuft.
  - Prüfung: critical · Test mit geänderter Datei: bestätigen und abbrechen · manual
- [ ] Laufende Sessions und Shells überstehen den Weg, oder Minimap nennt sie vorher.
  - Prüfung: critical · Test mit laufender Session und offener Shell; kein zweiter Prozess schreibt in dieselbe Session · manual
- [ ] Der Entzug erreicht jedes Fenster, in dem Code dieses Ordners läuft, auch wenn es mehrere Fenster derselben Umgebung gibt. Fenster anderer Umgebungen bleiben, wie sie sind.
  - Prüfung: standard · Test mit zwei Umgebungen; der Fall mehrerer Fenster derselben Umgebung als Test oder mit Begründung, dass es ihn nicht gibt · manual
- [ ] Lässt sich der Entzug nicht speichern, sagt die Oberfläche es, und sie behauptet nicht, das Vertrauen sei entzogen.
  - Prüfung: standard · Test mit gescheitertem Schreiben · manual
- [ ] Für das Abschalten und für geänderten Inhalt einer vertrauten Erweiterung ist entschieden, ob dasselbe gilt. Das Ergebnis ist gebaut oder steht als Grenze in der Oberfläche oder der Dokumentation.
  - Prüfung: review · Entscheidung unter `## Comments`; Probe je Lage · manual
- [ ] `docs/erweiterungs-api.md` sagt, was beim Entziehen mit dem Fenster-Teil und dem Haupt-Teil geschieht.
  - Prüfung: review · Abschnitt „Vertrauen je Ordner“ gegen das Verhalten gelesen · manual

## Nicht geprüft

- macOS, Windows und die gepackte App.
- Was das Neuladen mit ungespeicherten Dateien, laufenden Sessions und Shells macht.
- Schreibende Aufrufe nach dem Entziehen; die Probe rief nur lesend.
- Eine offene Seite, Liste oder ein Feld der Erweiterung im Moment des Entziehens.
- Erweiterungen aus den Nutzerdaten und aus dem Entwicklungsordner sowie zwei Fenster zugleich.
- Ein Absturz oder Fehlschlag, nach dem der Kern eine Erweiterung abschaltet.

## Comments

- 2026-12-25: Kein älteres Ticket und keine Entscheidung dazu gefunden: gesucht in `.scratch/`, ADR 0021 und der Zielarchitektur. E86 regelt, wer `owner` ist, E164, wann die Vertrauensfrage kommt; beide sagen nichts über schon geladenen Code. Ticket 11 verlangt, dass sich das Vertrauen zurücknehmen lässt, prüft aber keinen Timer ohne `own`. [55](55-erweiterungen-nur-der-mensch-vertrauen-neustart-entwicklungs.md) macht aus dem Zurücknehmen eine Operation und ändert seine Wirkung nicht.
- 2026-12-25 (Entscheidung des Nutzers): E272: Nach dem Entziehen lädt Minimap das Fenster neu und fragt vorher, wenn etwas ungespeichert ist. E273: Beim Abschalten lädt es nicht von selbst neu; ein Hinweis mit einem Knopf sagt, dass geladener Code noch läuft. Für geänderten Inhalt einer vertrauten Erweiterung ist nichts entschieden; das bleibt eine benannte Grenze.
