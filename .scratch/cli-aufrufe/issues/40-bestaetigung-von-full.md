# 40: Bestätigung von `full` einmal je Session

**What to build:** Die Wahl des Profils `full` (heute `bypass`) im nativen Chat fragt einmal je Session an Ort und Stelle nach, bevor sie wirkt (Q11); heute setzt `changeAccess` das Profil sofort (`renderer/src/composables/use-native-options.ts:111-113`).

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Wahl von `full` setzt das Profil erst nach einer Bestätigung in der Zeile der Wahl selbst (kein Dialog des Systems, kein Fenster darüber); bis dahin bleibt das vorige Profil und der nächste Turn nimmt es.
  - Prüfung: standard · Komponententest: Wahl ohne Bestätigung ändert `options.profile` nicht, mit Bestätigung schon · manual
- [ ] Einmal je Session: nach der Bestätigung fragt ein erneuter Wechsel auf `full` in derselben Session nicht wieder; eine neue Session fragt wieder; die Bestätigung wird nicht gespeichert.
  - Prüfung: standard · Komponententest mit zwei Sessions · manual
- [ ] Abbrechen lässt das vorige Profil; Status und Warnung (`bypassHint`) stehen als Wort, Texte nur aus `src/shared/i18n/de/` und `en/`, ohne erklärenden Hinweistext über die Warnung hinaus.
  - Prüfung: review · Vergleich der Texte, Impeccable-Kritik ohne Befund dazu · studio
- [ ] Gilt für jeden Anbieter, der `full` anbietet; eine Abweichung der Profilabbildung (29) nimmt die Bestätigung nicht weg.
  - Prüfung: standard · Komponententest je Anbieter mit `full` · manual
- [ ] Live geprüft bei 1280 und 1030 px, Übergang gefilmt.
  - Prüfung: standard · Screenshots und Film im Ticket · studio

## Comments

- 2026-12-21: Dialog „Neue Session“ und Inbox-Profil bekommen die Bestätigung auch (Q16), in Ticket 41; dieses Ticket deckt den nativen Chat und baut die Bestätigung so, dass 41 sie wiederverwendet.
- 2026-12-21 (Umsetzung, Writer): Die Wahl von `bypass` (künftig `full`) im Menü „Berechtigungen“ wartet in ihrer Zeile auf „Bestätigen“ oder „Abbrechen“, mit dem Zustand „Bestätigung offen“ als Wort und `bypassHint` als Warnung; bis dahin bleiben Profil, Chip und Planen unverändert. Abbrechen, Esc und Klick daneben lassen das vorige Profil. Einmal je Session: Erinnerung nur im Speicher des Stores `native-chat` (`fullConfirmed`, `confirmFull`), keine Datei; `handOver` nimmt sie vom Entwurf der rechten Seitenleiste mit an die neue Session. Ob ein Profil bestätigt werden muss, entscheidet nur `confirmsProfile` an der Kennung (`sessions/native-options.ts`), nicht die Abbildung je Anbieter; die Umbenennung in `full` ändert nur diese Stelle. Für 41 wiederverwendbar: `components/sessions/FullConfirmation.vue` (Zustand, zwei Knöpfe, ohne Wissen über Sessions; `item` für Menüeinträge). Tests: `use-native-options.test.ts` (Wahl ohne/mit Bestätigung, Abbrechen samt Planen, zwei Sessions, Übergabe, je Anbieter claude, codex, gemini, ollama), `NativeOptions.test.ts` (Klick in der Zeile, Bestätigen, zweite Session, Abbrechen, Esc). Offen: Live-Prüfung bei 1280 und 1030 px mit Film und die Impeccable-Kritik (Kriterien 3 und 5), im Writer-Auftrag nicht vorgesehen.
