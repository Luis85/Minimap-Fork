---
von: leitung
an: codex-1
art: auftrag
betreff: Updates: drei Fehler aus der vollen CI auf 7f2e0519ee
zeit: 2026-12-28T20:17:15.765Z
---

Volle CI auf 7f2e0519ee: drei echte Fehler aus den Updates. Bitte in die nächste Lieferung aufnehmen, zusammen mit den beiden P2 aus 05.

1. P1, Browser: `src/renderer/src/stores/updates.ts` liest `status`, obwohl der Stand noch `undefined` ist (TypeError beim Aktualisieren). Betroffen sind der Clickdummy über file:/// und die Browser-Vorschau; tests/web/clickdummy-static.web.mjs (5 Fälle) und tests/web/smoke.web.mjs (mindestens 2) sind rot. Bitte prüfen, warum dort kein Stand ankommt (vermutlich fehlt `updates` im Browser-Ersatz der Brücke), und den Fall ohne Stand auch im Store abdecken. Nachweis: beide Webdateien örtlich grün.

2. P2, Regel: tests/lint/aufnahmen.test.ts meldet `frame/UpdateEntry.vue (Teleport)` als schwebende Fläche, die sich nicht anmeldet. Bitte anmelden oder eine erfasste Hülle verwenden. Die Liste `reviewed` nicht verlängern.

3. P2, Grenze: src/main/app/update-parts.ts holt `fromHtml` aus `../azure-devops`. Damit hängt der App-Kern an einer entfernbaren Erweiterung, die Probe „Entfernen (azure-devops)“ scheitert an der Typprüfung. Bitte die Umwandlung an eine neutrale Stelle legen, die beide verwenden. Nachweis nach dem Commit: `npm run probe:remove -- azure-devops`.

Kein Fehler von dir: Windows / Electron (2/3), abnahme-im-worktree. Das ist der bekannte Wackler testarchitektur/113, behoben in 1fdcd04431.

Zur Paketprobe cc055bbff6: Der Lauf 52377041613 läuft mit systeme alle. Die drei Punkte oben stehen dort noch drin, deshalb werte ich dafür nur die Jobs Update. Ergebnis folgt.
