# 122: Alle Fenster und Geräte sehen einen Chat, einer schreibt

**What to build:** Jedes Fenster und jedes gekoppelte Gerät meldet sich an einem Chat an und sieht ihn live. Nachrichten des Nutzers reihen sich ein, gleich von wo; andere Aufrufer bekommen `session-busy`.

**Type:** task

**Blocked by:** 100, 121

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 8 · Entscheidungen 373, 381

**Anforderungen:** A3, A9, A24

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Heute gehört ein nativer Chat dem Fenster, das ihn zuerst bedient (`controls` in `src/main/ipc/routes/native.ts`); ein zweites beobachtet nur und bekommt `busy`. Fenster und Handy gelten am Tor schon als derselbe Schreiber (E201, `sameWriter` in `src/main/providers/ownership.ts`). Vorgemerkte Nachrichten liegen teils im Entwurf des Fensters (`items` in `src/shared/sessions/native-draft.ts`), teils in der Reservierung.

Für Terminals ändert sich nichts: Der Bildschirm und die Tasten gehören einem Fenster (`nextAccess`).

## Abnahmekriterien

- [ ] Das Register führt je Chat, wer angemeldet ist: Fenster und Geräte. Wer geht, neu lädt oder die Verbindung verliert, ist abgemeldet, ohne dass der Lauf endet.
  - Prüfung: critical · Test mit zwei Fenstern und einem Gerät: Neuladen, Schließen, Verbindungsabbruch · manual
- [ ] Ein zweites Fenster schreibt in denselben nativen Chat, statt nur zu beobachten. Läuft etwas, wird die Nachricht gelenkt oder vorgemerkt; alle Angemeldeten sehen dieselbe Reihenfolge.
  - Prüfung: critical · E2E mit zwei Fenstern; Test mit gleichzeitigem Senden aus Fenster und Handy · manual
- [ ] Zu jeder Zeit läuft höchstens ein Auftrag. Eine vorgemerkte Nachricht geht genau einmal hinaus; nach einem Absturz sendet Minimap sie nicht von selbst.
  - Prüfung: critical · Test mit Absturz vor und während der Zustellung · manual
- [ ] Der Nutzer kann jeden Lauf unterbrechen und übernehmen, auch den eines Agenten. Ein Gerät braucht dafür seine Rechte (E168). Ein Agent oder fremdes Programm bekommt dabei `session-busy` und schreibt nicht weiter.
  - Prüfung: critical · Test je Art von Aufrufer mit altem Zaun · manual
- [ ] Der Entwurf bleibt je Composer eigen: Kein Fenster überschreibt den Text eines anderen (110).
  - Prüfung: critical · Test mit zwei Composern am selben Chat · manual
- [ ] Ein Chat zeigt als Wort, wenn gerade ein Agent oder ein anderes Gerät schreibt, in Deutsch und Englisch.
  - Prüfung: review · Komponententest; Live-Prüfung mit zwei Fenstern · manual

## Comments

- 2026-12-28: Vom Architekten zu bestätigen: Die Warteschlange im Entwurf (`items`) zieht hier in den Session-Dienst, weil E381 ihm das Einreihen gibt. Bis dahin bleibt sie beim Entwurf.
