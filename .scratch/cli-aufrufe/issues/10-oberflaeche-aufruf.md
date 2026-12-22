# 10: Teil „Aufruf“ in Einstellungen › Anbieter

**What to build:** Der abgenommene Clickdummy als Teil der App: je Anbieter (außer Ollama) Programm mit Wählen und Zurücksetzen, Weg, Vorschau des Aufrufs, Werte mit Ändern, Entfernen und Zurücksetzen, Zusatzargumente, Zusatzvariablen (Name, Wert, geheim) und „Alle zurücksetzen“; bei Codex die RPC-Werte lesend.

**Type:** task

**Blocked by:** 07, 08, 09

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Wie im abgenommenen Clickdummy; Texte nur aus `src/shared/i18n/de/` und `en/`.
  - Prüfung: review · Vergleich mit dem Clickdummy in der App · studio
- [ ] Ändern, Entfernen und Zurücksetzen eines Werts ändern die Vorschau sofort; der nächste Start nimmt genau den gezeigten Aufruf.
  - Prüfung: standard · Komponententest mit der Fake-API und E2E-Journey mit Fake-CLI · manual
- [ ] Die Ersetzung der Einstellung der Codex-Terminals: der alte Ort zeigt das Programm nicht mehr doppelt.
  - Prüfung: standard · Komponententest · manual
- [ ] Ein Grund (`flag-locked`, `flag-unknown`, `value-invalid`, `program-missing`, `program-incompatible`) steht als Wort am Wert, an der Zusatzvariable oder am Programm; ohne lesbare Hilfe „nicht prüfbar“.
  - Prüfung: standard · Komponententest je Grund · manual
- [ ] Zusatzvariablen: Hinzufügen, Ändern, Entfernen; geheime Werte und Minimaps feste Variablen erscheinen nur gekürzt, auch in der Vorschau.
  - Prüfung: standard · Komponententest mit der Fake-API · manual
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio
- [ ] Alle Wege des Anbieters erscheinen, auch Proben, Sitzungsbefehle und Kontingent; Wege ohne einstellbaren Eintrag nur lesend; eine Probe zeigt je Aufruf eine eigene, echte Zeile statt der Vereinigung aller Wörter (Q19).
- [ ] Die Spalte von „Aufruf“ ist 860 px breit wie „Vorlagen“ (Q20).
- [ ] Einzelne Werte speichern sofort; Zusatzargumente und Zusatzvariablen erst mit „Übernehmen“ (Q21).
- [ ] Das Fenster bekommt den Wert einer geheimen Zusatzvariable nie, nur ob er gesetzt ist; Bearbeiten ersetzt ihn, gelesen wird er nicht zurück (Q22).
- [ ] „Aufruf“ zeigt je Weg nur die Namen der dort benutzten Variablen, jeder mit Verweis auf seinen Eintrag in Vorlagen › Variablen; die volle Liste steht nur im Reiter (Q23).
- [ ] Die Kopierzeile ist unter Windows in PowerShell-Schreibweise, sonst POSIX-Shell (Q24).
- [ ] Abweichungen vom Clickdummy nur nach Q19–Q24 (Q18).

## Comments
- 2026-12-22 (Interview, Orchestrator): Entscheidungen Q18–Q24 in der Spec; Kriterien oben ergänzt.
