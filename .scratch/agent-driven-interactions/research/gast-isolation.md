# Versuch: Interaktionsseite im eigenen Gast (Auftrag 03)

Stand: 17. Dezember 2026. Frage aus Q72: Taugen `BrowserHost` und die Gast-Policy des Studios für eigene HTML-, CSS- und JavaScript-Seiten einer Interaktion? Antwort: ja, mit einer eigenen Policy statt der Quellpolicy des Studios und einem zweiten Host je Policy.

## Aufbau

- Ein eigener `electronBrowserHost` mit `createInteractionPolicy` (`src/main/adapters/electron/interaction-policy.ts`). Gastverwaltung, Partitionen, Debugger, Aufnahmen und Lebenszyklus kommen unverändert aus dem Host. Quell- und Rechtepolitik sind getrennt.
- Adresse: eine Quelle `file` mit Paketwurzel als `root`, HTML-Datei als `entry` und Instanz als `isolation` (Muster der Interaktions-IDs). Geladen wird `minimap-interaction://package/<entry>`.
- Partition `interaction:<Instanz>`: flüchtig, je Instanz, nie `studio:`. Gemeinsam genutzt aus dem Studio: `denyEverything`, abweisender Proxy, Abfangen der Dialoge und die Rahmen-CSP (`FRAME_CSP`), erweitert um das eigene Schema als Quelle für Skripte, Stile, Bilder, Schriften und Medien.
- Das Schema liefert nur Dateien unter der Paketwurzel: einfache Namen ohne Punktdatei, `..`, Prozentzeichen oder `\`, höchstens acht Ebenen, feste Liste von Endungen und Typen, kein Verweis (`kind` ohne Folgen), höchstens 4 MB je Datei (`readBytes` prüft Zugehörigkeit und Größe).
- Rückweg: CDP-Bindung `__minimapInteractionBridge`, nur Text, nur aus dem Standardkontext des Hauptrahmens. Das SDK `minimap` mit `select` und `request` steht als erstes Skript in jeder HTML-Datei des Pakets. Valibot liest jede Nachricht (Fassung 1, höchstens 16 KB, nur `selection` und `request`). Heraus kommt ein Vorschlag (`GuestProposal`), nie eine Antwort.

## Befunde

- Das Paket mit `index.html`, `style.css`, `app.js` und `probe.js` lädt offline über das nicht privilegierte Schema. Relative Adressen lösen sich auf (Chromium 140 liest nicht-spezielle Schemata nach WHATWG). `%2e%2e` wird beim Lesen der Adresse zu `..` und bleibt im Paket.
- Mit `sandbox allow-scripts` ohne `allow-same-origin` ist die Herkunft `null`. `localStorage`, `indexedDB` und Cookies scheitern in der Seite. Die Trennung der Partitionen ist darum im Hauptprozess belegt: zwei Sessions, keine davon die Standard-Session, keine dauerhaft, ein Cookie der einen fehlt in der anderen.
- Netz: Fetch, XHR, Bild, Skript, CSS, Prefetch, Iframe, `import()`, WebSocket, EventSource, Beacon, CSS-Hintergrund, Worker, Formular, WebRTC (STUN und TURN) und Pop-up erreichen keinen rohen TCP- oder UDP-Lauscher. Erste Schicht ist die CSP. Mit `Page.setBypassCSP` abgeschaltet bleibt der Lauscher still: Filter der Session, Navigationsschutz, WebRTC-Regel und Proxy halten allein.
- Dateien: `file:` als Skript, Bild und Fetch, `../`, `%2e%2e/`, `..%2f` scheitern. Die Datei neben dem Paket läuft nie.
- Node und App: kein `require`, `process`, `module`, `Buffer`, `electron` oder `ipcRenderer`. `minimap` hat nur `request` und `select`, eingefroren. `alert` kommt nie (Sandbox ohne `allow-modals`, `disableDialogs`, CDP).
- Navigation aus der Seite (Lauscher, `file:`, andere Paketdatei, Meta-Refresh) hält an. Die Seite bleibt dieselbe.
- Ein Prüf-Gast meldet `select` und `request` als Vorschläge mit seiner Instanz. Gefälschte `answer`-, `submit`- und bestätigte Nachrichten über die Bindung kommen nicht an.

## Grenzen

- CDP-Befehle an die Seite kommen erst an, wenn ihr Renderer steht, also mit dem ersten Laden. `Page.addScriptToEvaluateOnNewDocument` griff im ersten Dokument nicht. Darum setzt das Schema das SDK in das HTML. Die Bindung kann im ersten Dokument nach den ersten Skripten kommen. Das SDK hält bis zu 16 Nachrichten etwa fünf Sekunden lang.
- Dateiauswahl und Brücke sind deshalb keine Bedingung vor dem Laden. Scheitern sie, schließt die Policy den Gast. Vor dem Laden prüft sie Schema, Proxy (`resolveProxy`), flüchtige Partition, keine Preloads, Session und WebRTC-Regel des Gastes. Andernfalls `capability-unavailable`.
- Electron 45 hat kein öffentliches Nachlesen der `webPreferences` (`getLastWebPreferences` fehlt). Sandbox, `contextIsolation` und fehlender Preload stehen fest in `browser-guest.ts`. Belegt sind sie durch Unit-Tests und die Probe in echtem Chromium.
- Die CSP-Richtlinie `webrtc` kennt Chromium nicht. WebRTC sperren die Regel am Gast und der Proxy.
- Eine Partition bleibt bis zum Ende der App (etwa 0,7 MB, Spike 03). Je Instanz entsteht eine neue. Viele Instanzen in einer Sitzung brauchen ein Budget oder eine Wiederverwendung.
- Für die App ist ein Gast des zweiten Hosts kein Studio-Gast. `guardEveryPage` behandelt ihn wie eine App-Seite und ist dabei strenger. Ticket 04 muss `isGuest` beider Hosts zusammenführen.
- Mehrere Gäste derselben Instanz teilen Partition und Vorschläge. „Ein aktiver Besitzer pro Gast“ setzt Ticket 04 durch.
- HTML wird als UTF-8 gelesen, um das SDK einzusetzen. Andere Kodierungen kommen verändert an.
