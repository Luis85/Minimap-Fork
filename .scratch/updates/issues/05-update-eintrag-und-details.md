# 05: Update-Eintrag im Kopf und Details mit Release-Notes

**What to build:** Ein ruhiger Eintrag im Kopf der App zeigt „Update bereit · 0.2.0“ (macOS: „Update verfügbar · 0.2.0“); ein Klick öffnet die Details mit Release-Notes und „Neu starten und aktualisieren“.

**Type:** task

**Blocked by:** 03

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md) Entscheidungen 6, 7, 12; `PRODUCT.md` (ruhig statt aufdringlich, Status immer auch als Wort); `src/main/quit/` (Rückfrage beim Beenden).

Ohne Clickdummy (Entscheidung im Grilling): Platz und Aussehen folgen den vorhandenen Einträgen im Kopf und dem Design-System unter `src/renderer/src/styles/`.

## Abnahmekriterien

- [ ] Der Eintrag erscheint erst, wenn ein Update bereit (Windows, AppImage) oder verfügbar (macOS, AppImage ohne Schreibrecht) ist, mit Wort und Version, nicht nur als Punkt. Während Prüfen und Laden zeigt der Kopf nichts. Keine Systembenachrichtigung, kein Dialog.
- [ ] Die Details zeigen Version, Datum und den Text des GitHub-Releases über die vorhandene Markdown-Vorschau (bereinigt, Links öffnen im Browser) und einen Link zur Release-Seite.
- [ ] Bereit: „Neu starten und aktualisieren“ geht durch die vorhandene Rückfrage beim Beenden (laufende Sessions und Terminals mit Status als Wort, Abbrechen möglich) und installiert dann. Ohne Klick installiert sich das Update beim nächsten normalen Beenden.
- [ ] Nur Hinweis: statt des Knopfs der Download-Link zum Release.
- [ ] Gescheitert (nach einer Prüfung von Hand): Zustand als Wort und „Erneut versuchen“.
- [ ] Mit Tastatur bedienbar, Texte nur aus dem Katalog, Deutsch und Englisch.

## Comments

Grenze des einmaligen Hinweises nach der Übergabe an den Installer (28.12.2026). Der nächste Start vergleicht die gerade laufende Version mit der erwarteten. Wer nach erfolgreicher Installation vor diesem ersten Start von Hand eine ältere Version einspielt oder während der Installation noch die alte Fassung startet, kann deshalb ebenfalls „Update nicht installiert“ sehen. Ein Erfolg oder Abbruch des externen Installers ist zu diesem Zeitpunkt nicht direkt beobachtbar.
