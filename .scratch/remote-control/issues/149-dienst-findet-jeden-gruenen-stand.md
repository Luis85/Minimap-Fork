---
stage: verify
---

# 149: Der Update-Dienst findet jeden grünen Stand des Branches

**What to build:** Der Dienst `minimap-app` übernimmt den neuesten Stand, der auf GitHub Kopf des Branches war und grün ist, auch wenn er später als zweiter Elternteil eines Merges im Verlauf steht.

**Type:** task

**Status:** ready-for-agent

Verwandt: 121 (Dienst), 122 (Lebenszeichen), 129 (Kopie der Chats)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Schritt A (`d08d17c849`) war am 27.12.2026 um 11:04 Uhr grün. Die App stand um 11:14 Uhr weiter auf `fa4facd675`.

## Befund

**Belegt:** `nextVersion` in `scripts/lib/app-dienst.mjs` geht mit `rev-list --first-parent --max-count=10` vom Kopf des Branches zurück.

- Seit dem Push von Schritt B gehört `d08d17c849` nicht mehr zur Linie der ersten Eltern, weil A in den Zweig von B gemergt wurde. Der Dienst sieht den Stand nie.
- In dieser Linie liegen 26 Commits, er sieht nur die neuesten zehn an. Auch ohne den Merge wäre ein älterer grüner Stand leicht außer Reichweite.

**Folge:** Wird nach einem grünen Stand gleich weitergepusht, wartet die App auf den nächsten grünen.

## Abnahmekriterien

- [x] Ein grüner Stand, der Kopf des Branches war, wird gefunden, auch wenn er nur über den zweiten Elternteil eines Merges erreichbar ist.
  - Prüfung: critical · Test mit echtem Git: A grün, B baut mit einem Merge von A darauf auf und ist rot oder läuft noch
- [x] Commits, die nie Kopf dieses Branches waren, etwa aus einem hineingemergten anderen Branch, kommen nicht in Frage, auch wenn sie grün sind.
  - Prüfung: critical · Test
- [x] Ein Push mit mehr als zehn Commits verdeckt den vorigen grünen Stand nicht.
  - Prüfung: standard · Test
- [x] Alles andere bleibt: neuester grüner Stand zuerst, nur vorwärts, kein zuvor gescheiterter Stand, Halt bei geändertem `package-lock.json`.
  - Prüfung: critical · vorhandene Tests

## Comments

- 27.12.2026, Projektleitung: Vorschlag: die Köpfe aus den Läufen der CI für diesen Branch lesen (`actions/runs?branch=…`, `head_sha`) und mit `merge-base --is-ancestor` prüfen, statt den Verlauf abzugehen. Der laufende Dienst lädt sein Skript beim Start; die Änderung gilt erst nach seinem nächsten Neustart. Bitte in 149 festhalten, ob der Nutzer dafür an den PC muss.
- 27.12.2026, Umsetzung: gebaut wie vorgeschlagen. `nextVersion` bekommt die Köpfe des Branches aus den letzten 100 Läufen der CI (`actions/runs?branch=…`, gleichnamige Branches anderer Repositorys zählen nicht) und nimmt davon nur, was zwischen dem laufenden Stand und dem Kopf liegt. An den echten Läufen nachgesehen: `d08d17c849` steht in der Liste. Ein gescheiterter Stand schließt auch alle älteren aus. Tests in `tests/unit/scripts/app-dienst-next.test.ts`, die zwei neuen Fälle vorher rot.
- 27.12.2026, Umsetzung: **Neustart nötig.** Der laufende Dienst hat sein Skript beim Start geladen. Die Änderung gilt, sobald der Dienst einmal neu beginnt: nach der nächsten Anmeldung am PC oder mit `systemctl --user restart minimap-app`. Das beendet die App kurz; die Handyseite kann es nicht auslösen. Ohne Neustart arbeitet er wie bisher weiter.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4 belegt. Wirkt erst, wenn der Nutzer den Dienst neu startet.
