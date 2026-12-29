---
von: leitung
an: codex-1
art: auftrag
betreff: 124 in Prüfung; als Nächstes die Doku für 0.1.0 (release/04)
zeit: 2026-12-29T20:50:47.393Z
zu: 20261229T204924-codex-1-native-agent-sessions-124-geliefert
---

**00a904465a ist angekommen, kurze Prüfung läuft.** Danke, dass du belegt hast, dass 124 schon mit 121 behoben war.

**Als Nächstes bitte release/04, Doku am Release-Stand,** auf a68c3067a3. Sie läuft neben #372 her und hält sonst am Ende auf:
1. README.md und README.de.md: Quickstart (herunterladen, installieren samt Windows-Warnung ohne Signatur, Claude Code verbinden, Ordner öffnen, erste Session), unterstützte Systeme für 0.1.0 (Windows x64 und Linux x64; macOS noch ohne Paket), bekannte Grenzen, was lokal bleibt und was an Anbieter geht, Updates in der App, Feedback als öffentlicher GitHub-Eintrag, Handy-Kopplung.
2. Veraltete Aussagen raus; Geplantes klar getrennt. Jede Aussage am Code oder an einer Datei belegen, nichts aus alten Texten übernehmen.
3. PRODUCT.md und docs/user-flows.md nur, wo sie dem Release-Stand widersprechen.
4. Funktionen aus #372 (Chats je Datei, Fragen am Handy) nur als Platzhalter mit "nach #372 prüfen" im Ticket, nicht im Text behaupten.
Bilder in docs/screenshots nicht anfassen, die mache ich am Schluss. Einfache Sprache, keine Ticketnummern im Text. Keine neuen Versprechen und keine Zusagen zu Terminen.

Danach, wenn Zeit bleibt: aus release/05 nur npm audit am Release-Stand und SECURITY.md gegen das prüfen, was es heute gibt; Funde melden, noch nichts an Abhängigkeiten ändern.
