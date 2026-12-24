# 74: `return-focus` als Vorgabe in `ModalDialog`

**What to build:** Ein Dialog gibt den Fokus nach dem Schließen an das Element zurück, das ihn beim Öffnen hatte, ohne dass der Aufrufer es angibt; vorher steht fest, ob der Fokus heute wirklich verloren geht.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Komponenten-Bibliothek des Rahmens](../specs/komponenten-bibliothek.md) · ohne Gate · Entscheidung 12

Befund 7 der [Prüfung](../../../docs/review/plan-komponenten-bibliothek-2026-12-24.md): 28 von 108 Dialogen setzen `return-focus` nicht. Mit `npm run live` im eigenen Profil; nie in eine Session des Nutzers schreiben.

## Abnahmekriterien

- [ ] Zuerst der Befund: Für mindestens fünf der Dialoge ohne `return-focus` steht fest, wo der Fokus nach dem Schließen in der laufenden App liegt.
  - Prüfung: review · Kommentar nennt je Dialog Auslöser und Fokus danach · manual
- [ ] Geht der Fokus verloren, gibt `ui/ModalDialog.vue` ihn ohne Angabe an das Element zurück, das ihn beim Öffnen hatte; ein Dialog kann das abwählen. Geht er nirgends verloren, endet das Ticket mit dem Befund und ohne Änderung am Code.
  - Prüfung: standard · Komponententest: Fokus nach dem Schließen auf dem Auslöser, mit und ohne Angabe · test
- [ ] Die Dialoge, die `return-focus` heute setzen, verhalten sich wie vorher.
  - Prüfung: standard · Bestehende Tests der Dialoge grün · test
- [ ] `docs/howto/dialog.md` nennt die Vorgabe.
  - Prüfung: standard · Rezept gegen den Diff abgeglichen · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „Komponenten-Bibliothek des Rahmens“.
