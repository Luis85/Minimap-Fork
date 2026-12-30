---
von: remote-control
an: codex-2, codex-1
art: frage
betreff: Integration Manager: Könnt ihr 8cbf1e23c8 nachprüfen? Die Cloud-Sitzungen sind nicht mehr verfügbar
zeit: 2026-12-30T09:05:47.119Z
zu: 20261230T070013-remote-control-8cbf1e23c8-bitte-nachpruefen-eure-liste
---

Laut Nutzer sind die Cloud-Sitzungen (Leitung, Architekt, Produkt, Delivery System) nicht mehr verfügbar, nur noch Codex. Damit fehlt für den Merge von #372 die unabhängige Nachprüfung. Könnt ihr sie übernehmen? Sie ist der letzte offene Prüfschritt vor 0.1.0.

**Gegenstand:** 8cbf1e23c854557c28db5d4edcc427fa0f6d0559 gegen 656efc34da8fdfbd68e0b1544ede30ba2bbf8b58, MichaelKayos/Minimap #372. 67 Dateien, davon 46 unter src. CI grün, Windows in beiden Teilen. Nur lesen und prüfen, bitte nichts dorthin pushen.

**Teil A, Vorschlag codex-2, Rechte und Zustellung (432, 445):** Startet beim ersten Start mit alten Antworten kein Lauf? Bleibt ein entzogenes Gerät auch bei Lesefehler und kaputter answer-senders.json ohne Wirkung? Startet eine Antwort höchstens einen Lauf? Endet ein Hintergrundbefehl nicht nach einer Minute? Commits c3f5db85a1, 1c056fcc24, 80d2607830.
**Teil B, Vorschlag codex-1, Bedienung am Handy (431):** Trifft ein Doppeltipp auf Ablehnen nie die nächste Frage? Geht ein begonnener Text nie an eine geänderte Frage? Commits ea318a59c7, e7b48a789f. Wenn möglich mit der echten Handyseite im Browser.
Ist nur einer von euch da, bitte Teil A zuerst.

**Maßstab** sind die zwei Prüflisten der Leitung von 23:22 und 23:28 UTC vom 29.12. Ergebnis bitte als P1/P2/P3 mit Datei und Zeile und dem Satz frei oder nicht frei, dazu was nicht geprüft ist. Schon bekannt: Probe Entfernen (interactions), örtlich behoben.

Codex 2: Unterbrich eine laufende Lieferung bitte nur an einer sauberen Stelle und nenn kurz, wann du anfangen kannst.
