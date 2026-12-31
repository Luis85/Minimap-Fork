# Electron 45 · Schutzmaßnahmen für Minimap 0.1.0

Stand 30.12.2026 nach Zusammenführung von `01ea15eef2` und `de4b079da3`. Maßstab sind die [20 Empfehlungen für Electron 45.7.0](https://github.com/electron/electron/blob/v45.7.0/docs/tutorial/security.md#checklist-security-recommendations) und die [Vorgaben für WebPreferences](https://github.com/electron/electron/blob/v45.7.0/docs/api/structures/web-preferences.md). Die Belege beziehen sich auf den Quelltext und die genannten Tests. Der Server ohne Fenster gehört nicht zum Umfang dieses Berichts. Für das ausgelieferte Paket zählt zusätzlich die Prüfung des jeweiligen Builds.

**Offen bleibt die Entscheidung über die Electron-Version** (Punkt 16). Für lokale Entwicklungsseiten, die HTML-Vorschau und den Export gelten die unten genannten Ausnahmen.

## Fenster und Inhalte

Die Tabelle kürzt `src/main/adapters/electron/` zu **Electron** ab. Die Fensteroptionen stehen in **Electron** `windows.ts:187–202` (App), `browser-guest.ts:86–96` (Gast) und `export-renderer.ts:82–94` (Export). Das Testfenster für die Handy-Verbindung hat eigene Optionen in `src/main/app/test-remote-control.ts:24–30`.

| Nr. | Empfehlung | Umsetzung und Beleg |
| --- | --- | --- |
| 1 | Inhalte über sichere Verbindungen laden | Die installierte Oberfläche kommt aus dem als sicher registrierten lokalen Ursprung `app://minimap`. Nur im Entwicklungsbetrieb ist der Vite-Server vorgesehen (**Electron** `windows.ts:152–160,215`). Remote Control nutzt HTTPS (`src/main/adapters/remote-control/index.ts:18,246`). Studio erlaubt für lokale Entwicklungsseiten HTTP auf dem eigenen Rechner (`src/shared/studio/source.ts:25,58–65`). |
| 2 | Node.js für fremde Inhalte ausschalten | App, Gast, Export und Testfenster setzen `nodeIntegration: false` in den oben genannten Fensteroptionen. Der Gast bekommt kein App-Preload. |
| 3 | Kontexte trennen | Alle vier Fensterkonfigurationen setzen `contextIsolation: true`. Die App übergibt das Objekt `minimap` über `contextBridge` (`src/preload/index.ts:19–24`). |
| 4 | Renderer in der Sandbox ausführen | Alle vier Konfigurationen setzen `sandbox: true`. Der HTML-Vorschau gibt der Hauptprozess zusätzlich die Sandbox-Regeln aus `src/shared/preview-frame.ts:22–23` mit. |
| 5 | Berechtigungsanfragen entscheiden | `src/main/app/ready-parts.ts:75` lehnt Anfragen ab. **Electron** `app-shell.ts:170–173` behandelt auch stille Prüfungen. `guest-policy.ts:86–88` verweigert dem Gast zusätzlich den Gerätezugriff. |
| 6 | Websicherheit aktiv lassen | App, Gast und Testfenster behalten den Standard `webSecurity: true`. **Electron** `export-renderer.ts:92` setzt ihn ausdrücklich. |
| 7 | Content Security Policy festlegen | **Electron** `windows.ts:42` liefert die Richtlinie aus `app-protocol.ts:31–47`. Skripte kommen aus der App oder aus Erweiterungsbündeln. Inline-Stile sind für die Darstellung zugelassen. Die isolierte HTML-Vorschau hat eigene Regeln für Skripte und Ressourcen (`src/shared/preview-frame.ts:22–23`). `tests/unit/main/adapters/electron/app-protocol.test.ts:58–78` gleicht die Kopfzeile mit dem HTML ab. |
| 8 | Keine unsicheren Ressourcen in HTTPS-Seiten ausführen | Die Fensteroptionen behalten `allowRunningInsecureContent: false`. Die HTTP-Angabe in `frame-src` dient der Linkentscheidung vor der Navigation (**Electron** `app-protocol.ts:22–29`, `src/main/explorer/preview-frame-guard.ts:60–73`). |
| 9 | Experimentelle Chromium-Funktionen ausgeschaltet lassen | Die vier Fensterkonfigurationen behalten die Vorgabe `experimentalFeatures: false`. |
| 10 | Keine zusätzlichen Blink-Funktionen einschalten | Keine der vier Konfigurationen setzt `enableBlinkFeatures`. |

## Navigation und Systemzugriff

| Nr. | Empfehlung | Umsetzung und Beleg |
| --- | --- | --- |
| 11 | Keine Pop-ups aus WebViews zulassen | Entfällt für das HTML-Element `webview`. Es ist standardmäßig deaktiviert. Für Gäste verwendet Minimap `WebContentsView` (**Electron** `browser-guest.ts:86`), mit gesperrten Pop-ups (`guest-policy.ts:159`). |
| 12 | WebView-Optionen vor dem Einbetten prüfen | Eine Prüfung einzelner Optionen entfällt, weil Minimap das Einbetten insgesamt ablehnt. `src/main/page/page-guards.ts:44–57` registriert den Schutz bei der Erstellung. `tests/unit/main/page/page-guards.test.ts:36–59` prüft das Verhalten. |
| 13 | Navigation begrenzen | Die App erlaubt nur das Neuladen derselben Adresse (`src/main/page/page-guards.ts:15–17,44–48`). Für Gäste und Interaktionsseiten gelten eigene Regeln auch bei Weiterleitungen (**Electron** `guest-policy.ts:159–167`, `interaction-policy.ts:194–203`). |
| 14 | Neue Fenster begrenzen | `src/main/page/page-guards.ts:19–22,54–57` lehnt das Öffnen per Seitenaufruf ab. Der Export sperrt neue Fenster und Navigation zusätzlich (**Electron** `export-renderer.ts:97–98`). |
| 15 | Externe Ziele vor dem Öffnen prüfen | `src/main/ipc/routes/app.ts:164–169` führt Links durch `openOutside` in `src/main/windows/window-guards.ts:18–26`. `src/shared/external-url.ts:5–15` akzeptiert HTTP und HTTPS ohne eingebettete Zugangsdaten. Die Release-Seite hat ein festes Ziel auf GitHub (`src/main/app/update-parts.ts:109`). |
| 16 | Electron aktuell halten | **Offen.** `package.json:135` und `package-lock.json:9752` legen 45.7.0 fest. Am 30.12.2026 meldete `npm view electron dist-tags.latest` die Version 45.8.3. Über eine Aktualisierung entscheidet die Release-Leitung. |
| 17 | IPC-Absender prüfen | Der Router erhält `fromAppWindow` in `src/main/app/phases/surface.ts:51`. Die Prüfung verlangt den Hauptrahmen, die App-Adresse und ein bekanntes Fenster (`src/main/ipc/sender.ts:35–46`). `tests/unit/main/ipc/router.test.ts:111,261` prüft die Ablehnung fremder Absender. |
| 18 | Eigenes Protokoll statt allgemeinem Dateizugriff nutzen | **Electron** `app-protocol.ts:13–20,54–74` und `windows.ts:36–42,212–215` ordnen App-Adressen Dateien im Renderer-Ordner zu. Ausnahme beim Export ist die lokale Druckseite per `file:`. Die eigene Sitzung begrenzt Zugriffe auf freigegebene Dateien, JavaScript ist aus (`export-renderer.ts:44–48,86–100`). |
| 19 | Electron-Schalter beim Paketbau festlegen | `electron-builder.yml:40–46` deaktiviert Node-Start, Node-Umgebungsoptionen, Debug-Argumente und zusätzliche Dateiprotokollrechte. ASAR-Prüfung und Laden nur aus dem Archiv sind konfiguriert. `scripts/package/check-win-package.mjs:57`, `scripts/package/check-mac-package.mjs:42` (Apple Silicon) und `scripts/package/check-linux-package.mjs:64` prüfen die Schalter im Programm. |
| 20 | Fremden Seiten keine Electron-API übergeben | `src/preload/index.ts:12–24` veröffentlicht die typisierte App-Schnittstelle im App-Fenster. `src/preload/electron-transport.ts:44` gibt nur den Nutzwert weiter. Der Gast hat kein App-Preload. Der Electron-Test zur HTML-Vorschau prüft die Trennung vom Elternfenster. |

## A11 · Was die Regressionstests beobachten

Die Tests unterscheiden das bloße Anzeigen von einer gewollten Aktion. Die App darf etwa einen lokalen Dateinamen auflösen. Entscheidend ist, ob eine Datei oder ein Browser ohne die vorgesehene Aktion geöffnet wird und ob Dateioperationen im freigegebenen Ordner bleiben.

| Bereich | Beobachtetes Verhalten | Belege unter `tests/unit/` |
| --- | --- | --- |
| Markdown | Fremdes Markup bleibt inaktiv. Die Darstellung öffnet keine externen Links. Für Bildpfade gelten eigene Freigaben. | `renderer/src/preview/untrusted-html.test.ts:86–160`, `renderer/src/components/preview/MarkdownView.links.test.ts:61` und `MarkdownView.images.test.ts:15,139` |
| HTML-Vorschau | Der Rahmen bleibt auf die Vorschau beschränkt. Ein Dateiverweis nach außen und ungültige Zuordnungen liefern keine Datei. | `main/explorer/preview-frame-guard.test.ts:104–114` und `main/explorer/preview-frame.platform.test.ts:52,120–135` |
| Canvas | Beim Anzeigen bleiben Datei- und Browseraktion aus. Erst der Klick öffnet das zugeordnete Ziel genau einmal. Ohne aufgelöstes Dateiziel bleibt auch der Klick wirkungslos. Lesen und Schreiben über Verweise nach außen sind getrennt geprüft. | `renderer/src/components/canvas/CanvasNode.test.ts:232,279` und `main/ipc/plugins/canvas/file.platform.test.ts:64,96,112,140` |
| Dateilinks | Markdown-Ziele außerhalb des Ordners gelten als fehlend. Terminal-Links werden beim Klick erneut geprüft. | `main/ipc/routes/markdown-links.test.ts:12–47` und `renderer/src/terminal/file-links.test.ts:170–219` |

Im echten Electron-Fenster prüft [Fremde Inhalte ansehen](../tests/e2e/jobs/04-projektdateien-lesen-und-aendern/fremde-inhalte-ansehen.e2e.mjs) die fehlende App-Brücke im HTML-Rahmen und die Bestätigung externer Links (Zeilen 135–202). Der Markdown-Fall prüft die Ordnergrenze und das Ausbleiben von Ausführung, Netzaufruf und neuem Fenster (Zeilen 223–301). Der App-Lauf gehört zur Release-CI. Die einzelnen Beobachtungen sind keine vollständige Aufzeichnung des IPC-Verkehrs.
