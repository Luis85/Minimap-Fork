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

- 2026-12-21: Ob die Bestätigung auch für `bypassPermissions` im Dialog „Neue Session“ und für `full` im Profil eines Inbox-Agenten gilt, ist offen (Spec, Ticket 27); dieses Ticket deckt den nativen Chat.
