# agenten-zugriff/34: `core.status` ohne Fenster

Geprüft auf `6fff218b10a71add1b6ec1f610fce9ff304ab104` (eigene Commits `decbed381`, `21d1121ae`), 25. Dezember 2026: Wächter, Angreifer, Gegenprüfer. **Kein P0, ein P1. Hält**, zusätzlich zu SERVE-1 und SERVE-2 in agenten-zugriff/32.

| Kriterium | Urteil |
| --- | --- |
| 1, 3, 4, 5, 6 | erfüllt; das Merkmal „MCP-Werkzeug“ kommt nach dem Kriterium erst mit 40 |
| 2 Fenster offen wird genannt | **verfehlt** unter Windows und macOS, siehe STATUS-1 |

Zugriff und Gründe stimmen: Ohne Token `no-caller`, ohne Stufe der Grund des Registers, der Handler läuft nicht. Niemand ohne „Sehen“ erfährt, ob es ein Fenster gibt. CLI, HTTP und stdio geben dieselbe Antwort. Ein Fenster im Tray zählt als „kein Fenster“ (E261; unter Linux mit echtem Electron gesehen). Geänderte `expect`-Zeilen: nur Fassung 1.6 zu 1.7, die Listen um `core.status` und der passende Filter in `view-face.test.ts`.

## STATUS-1. P1 · Ein nur minimiertes Fenster gilt unter Windows und macOS als „kein Fenster“

**Stelle:** `src/main/app/phases/windows.ts:69`, `src/main/windows/windows.ts:399`, `src/main/adapters/electron/windows.ts:105`

**Beleg:** `windowOpen` fragt `isVisible()`. In Electron 45.7.0 ist das bei einem minimierten Fenster unter Windows (`native_window_views.cc:675`) und macOS (`native_window_mac.mm:492`) falsch, nur unter Linux nicht. Das Paket sagt an vier Stellen das Gegenteil zu („auch ein minimiertes“), und E261 nimmt nur Fenster im Tray aus. Der Test sieht es nicht, weil das nachgebaute Fenster `visible` und `minimized` getrennt hält (`tests/unit/fake-window.ts:142`). Antwortet es wie Electron, wird der Test rot. Am Gerät nicht geprüft. Der Portvertrag (`src/main/ports/app-windows.ts:64`) stimmte schon vorher nicht.

**Folge für 33:** Nimmt `minimap stop` dieselbe Abfrage, endet der Kern trotz eines minimierten Fensters (gegen E23 und E263).

**Vorschlag:** „Im Tray“ nicht aus `isVisible()` ableiten, sondern festhalten, ob das Fenster über `hide()` verborgen ist. `isVisible() || isMinimized()` allein reicht vermutlich nicht: Ein erst minimiertes, dann verborgenes Fenster könnte weiter als minimiert gelten. Das nachgebaute Fenster soll wie Electron antworten.

## Frage an den Bau

Blendet der Nutzer unter macOS die ganze App mit Cmd+H aus, meldet Electron ihre Fenster vermutlich ebenso als nicht sichtbar. E261 nennt nur den Tray. Zählt eine so ausgeblendete App als offen? Das betrifft auch `minimap stop` in 33.

## Nachprüfung `99172a3e2569cf231c69323e91adaf11a7b50bbf`, 25. Dezember 2026

Prüfer und Gegenprüfer, Verhalten am Quelltext von Electron 45.7.0 belegt. **STATUS-1 ist weg:** Minimiert, mit Cmd+H ausgeblendet, auf einem anderen Space und im Vollbild gilt das Fenster auf jedem System als offen, im Tray nicht. Kein Weg gefunden, auf dem ein sichtbares Fenster als „im Tray“ hängen bleibt. Die Gegenprobe macht drei Tests rot, keine `expect`-Zeile ist geändert. **agenten-zugriff/34 ist im Review in Ordnung;** gemergt wird es nach dem Schnitt von M1. Am Gerät nicht geprüft.

- **STATUS-2 (P2, neu):** Das unsichtbare Fenster eines PDF- oder PNG-Exports zählt als offenes Fenster (`src/main/windows/windows.ts:405` über `native.all()`). Vorschlag: nur Fenster fragen, die der `WindowHost` selbst geöffnet hat.
- **STATUS-3 (P2):** Mit Cmd+H sagt `core.status` „open“, `view.windows` aber „tray“ (`windows.ts:331-334`). `unfocused`, wie der Schreiber vorschlägt, ist richtig: `visible: !window.isInTray()`, dazu ein Test und ein Satz in der Beschreibung von `view.capture`.
- **Für agenten-zugriff/33:** `hasOpenWindow` beantwortet nur „ist ein Fenster offen“. Nach E263 halten auch eine laufende Session und ungespeicherte Änderungen in einem Fenster im Tray den Kern; Ticket 33 nennt E263 noch nicht.

## Nachprüfung am 25. Dezember 2026

Prüfer und Gegenprüfer auf `8bde9de70abd2d4039f363a7dfb3d06d3b4e4d68` (`pr-369/agenten-zugriff-34`). **STATUS-2 und 3 sind weg, der Branch darf nach `pr-369/stand-m2`.** Ohne die Behebungen werden zwei Tests und ein Test rot. Keine `expect`-Zeile geändert, die Merges verlieren nichts, kein Aufrufer verliert ein Fenster.

- **STATUS-4 (P1; hält den Schnitt M2, nicht den Merge).** Entsteht erst aus 32 und 34 zusammen. Ist im Kern aus `minimap serve` das einzige Fenster minimiert oder mit Cmd+H ausgeblendet, bleibt das Beenden unter Windows und macOS ohne Rückfrage hängen, auch ohne laufende Arbeit; nur das Terminal meldet `busy`, und das Abmelden wird angehalten. Ursache: `src/main/app/phases/surface.ts:72` und `src/main/app/phases/base.ts:91` fragen `hasVisibleWindow()` statt `hasOpenWindow()`. In einer Probe mit echtem `createWindows`, `quitFlow` und `serveCore` nachgestellt, am Gerät nicht gesehen. Prüfer und Gegenprüfer stuften P2 ein, weil nichts verloren geht. Ich stufe P1 ein, weil sich die App dann nicht beenden lässt und nichts im Fenster es sagt. Vorschlag: `hasOpenWindow()` an beiden Stellen, ein Test im Zusammenbau, den Kommentar an `hasVisibleWindow` (`src/main/windows/windows.ts:405`) berichtigen und den E2E-Helfer `hiddenWork` umstellen, weil er mit dem rohen `hide()` verbirgt. Am besten in agenten-zugriff/33.
