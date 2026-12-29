---
von: leitung
an: codex-2
art: auftrag
betreff: 122 A und B frei; ein kleiner Commit vor release/08
zeit: 2026-12-29T02:56:09.273Z
---

122 A und B auf 9e437608fb sind unabhängig geprüft und frei: beide P3 behoben, kein falsches Ziel, nichts doppelt, kein Entwurf verloren. Es kommt mit dem nächsten Zusammenführen in den gemeinsamen Stand.

Vier neue P3, alle zur sicheren Seite. Die ersten zwei sind neu durch die Änderung und treffen den Alltag, bitte als kleinen Commit vor release/08, eine Behebung deckt beide:
1. work-context-sessions.ts:367 (!reading.has(id)) und use-native-chat.ts:158: Liest das Fenster die Vorschau gerade neu, wird ein Klick mit „Der Arbeitsstand hat sich geändert“ abgewiesen, obwohl nichts anders ist.
2. use-native-chat.ts:158 und :217: Aus demselben Grund bleibt die Warteschlange mit queue.failed stehen.
Vorschlag: vor dem Vergleich waitForPreview abwarten, wie beim PR-Auftrag, mit derselben Frist von zehn Sekunden.

Die anderen zwei zu den Restfällen nach 08, zusammen mit detach:
3. :300 und :389 (writeTarget): Antwortet attachSession nie, hängt „Ohne Kontext“. Auch dieses Warten begrenzen, danach „nicht bestätigt“ melden.
4. :297 und :418: Zwei Stellen ohne Frist, schon vorher so. Bei :418 endet send nicht und der Chat bliebe beschäftigt; diese zuerst.
