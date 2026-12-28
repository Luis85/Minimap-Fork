# 124: Der Nutzer übernimmt eine fremde Session

**What to build:** Mit „Übernehmen“ führt der Nutzer eine fremde Session in Minimap weiter. Es bleibt derselbe Eintrag, und zwei Programme schreiben nur, wenn er sich über das Ende des fremden irrt.

**Type:** task

**Blocked by:** 123

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 8 · Entscheidungen 370, 373, 386

**Anforderungen:** A9, A23, A24, A25

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Fortsetzen prüft heute, ob eine Session woanders läuft (`whereabouts` in `src/main/sessions/activity.ts`, Grund `elsewhere`), und lehnt dann ab. Belegt ist das Ende nur, wenn Minimap den Prozess kennt. E386 lässt sonst das Ja des Nutzers genügen und nennt das als einzige Ausnahme von „nie zwei Schreiber“.

## Abnahmekriterien

- [ ] Ist das Ende des fremden Programms belegt, übernimmt Minimap sofort. Läuft es nachweislich noch, weist es ab. Lässt es sich nicht sagen, fragt es einmal und übernimmt erst nach dem Ja.
  - Prüfung: critical · Test je Fall und Anbieter; Test: Prozessnummer inzwischen neu vergeben · manual
- [ ] Das Ja gilt für diese Session und diesen Versuch. Es wird nicht gemerkt, und kein anderer Aufrufer als der Nutzer kann es geben, auch nicht mit `confirmed: true`.
  - Prüfung: critical · Test je Art von Aufrufer; Test eines zweiten Versuchs · manual
- [ ] Der Eintrag behält Kennung, Titel und Verknüpfungen, bekommt den Standardagenten `minimap` und gilt danach als eigener Chat (104).
  - Prüfung: critical · Test: Eintrag vorher und nachher · manual
- [ ] Meldet sich das fremde Programm nach der Übernahme wieder oder taucht es in der Liste des Anbieters auf, startet Minimap nichts mehr in diesen Chat und zeigt „läuft auch woanders“ als Wort.
  - Prüfung: critical · Test mit erneuter Anmeldung und mit Prozess in der Liste · manual
- [ ] Stürzt Minimap während der Übernahme ab, ist die Session danach fremd wie zuvor oder „unklar“, nie frei.
  - Prüfung: critical · Test mit Abbruch an jeder Stelle · manual
- [ ] Die Rückfrage nennt Programm und Ordner und sagt in einem Satz, was passiert, wenn es noch läuft; Deutsch und Englisch. Das Handy bietet Übernehmen nicht an.
  - Prüfung: review · Komponententest; Live-Prüfung · manual

## Comments

- 2026-12-28: Offen, hält den Bau nicht auf: E386 verlangt das Ja, wenn das Ende nicht belegt ist, und sagt nicht, was gilt, wenn das fremde Programm nachweislich noch läuft. Heute weist Minimap das ab (`elsewhere`), und so baut es dieses Ticket. Empfehlung: dabei bleiben.
- 2026-12-28: Offen, hält den Bau nicht auf: ADR 0066 lässt Geräte als den Nutzer zählen, sagt aber nicht, ob er am Handy übernehmen darf. Dieses Ticket baut nur das Fenster, weil man am Handy nicht nachsehen kann, ob das Programm noch läuft.
