# 17: Oberfläche des Zugriffs: Anfrage, Statusleiste, Liste

**What to build:** Die leise Anfrage im Fenster, die Anzeige als Wort in der Statusleiste, die Liste mit „Beenden“ und die Vorab-Freigabe in den Einstellungen nach dem abgenommenen Clickdummy aus 04, auf dem Register aus 07 (Q9, Q10).

**Type:** task

**Blocked by:** 04, 07

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eine offene Anfrage erscheint leise im Fenster der Umgebung mit Name des Aufrufers, Ordner, Zeit, Stufe und wählbarer Frist (Vorgabe 15 Minuten); kein Systemdialog, kein Ton, kein Blinken.
  - Prüfung: standard · Komponententest · manual
- [ ] Die Statusleiste nennt als Wort, wer sieht oder steuert; ein Klick zeigt die Liste mit „Beenden“ je Eintrag; dieselbe Liste steht in der Gruppe „MCP-Server“ der Einstellungen.
  - Prüfung: standard · E2E-Journey: anfragen, erteilen, sehen, beenden · manual
- [ ] Vorab-Freigaben je Agent oder Client in den Einstellungen.
  - Prüfung: standard · Komponententest · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `en/`, kein erklärender Hinweistext.
  - Prüfung: review · Impeccable-Kritik ohne Befund · studio

## Comments

- 2026-12-20 (Prüfung: Spec-Review): Verhalten: „Beenden“ auf einem vorab erteilten Eintrag nimmt ihn aus der Einstellung (Widerruf bleibt bestehen, Entscheidung im Grilling).
