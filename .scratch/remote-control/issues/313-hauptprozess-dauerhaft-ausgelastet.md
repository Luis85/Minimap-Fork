# 313: Der Hauptprozess ist dauerhaft ausgelastet, die App antwortet langsam

**What to build:** Der Hauptprozess der App hat auch mit arbeitenden Chats genug Luft, damit Anfragen vom Handy sofort beantwortet werden.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-115 · Verwandt: 128 (Speicher des Hauptprozesses), 214, 296 und 297 (lange Vorgänge), 312

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer: „das laden der pr detailseite dauert ewig“. Kurz davor meldete er auch zähe Starts von Sessions (FB-104 bis FB-106).

## Was passieren sollte

Eine Seite, deren Daten auf dem Rechner liegen, steht nach höchstens einer Sekunde da.

## Schritte zum Nachstellen

1. App mit mehreren Chats laufen lassen, mindestens einer arbeitet.
2. Auslastung des Hauptthreads über 20 Sekunden messen.
3. Am Handy einen Pull Request öffnen.

## Ursache

**Belegt** (gemessen am 27.12.2026 zwischen 22:34 und 22:45 Uhr, App auf `9ae1fc5d24`, seit 22:27 Uhr laufend):

- Der Hauptthread des Hauptprozesses lag in zwei Messungen über 12 und 20 Sekunden bei 91 und 94 Prozent eines Kerns. Der ganze Prozess kam seit dem Start im Mittel auf 143 Prozent.
- Der Speicher schwankte zwischen 1,3 und 1,9 GB, dabei war die App keine 20 Minuten alt.
- In 12 Sekunden startete er mindestens 25-mal `git status`.
- GitHub selbst antwortete in 0,7 Sekunden, das Kontingent war fast unberührt. Der Rechner hatte 3,4 GB Speicher frei.

**Vermutet:** Der ausgelastete Hauptthread lässt jede Anfrage warten und ist damit der Hauptgrund für das langsame Laden. Womit er beschäftigt ist, ist offen. Zu prüfen: das Lesen und Schreiben der Verläufe arbeitender Chats, die häufigen `git status` und die neuen Teile des letzten Updates. Ob es vor dem Update schon so war, ist nicht gemessen; während der Messung arbeitete mindestens dieser Chat.

## Abnahmekriterien

- [ ] Zuerst ein CPU-Profil des Hauptprozesses im beschriebenen Zustand. Die größten Verursacher stehen mit Anteil hier in den Comments.
  - Prüfung: critical · review
- [ ] Mit drei arbeitenden Chats liegt der Hauptthread im Mittel über fünf Minuten unter 40 Prozent, in Ruhe unter 5 Prozent.
  - Prüfung: critical · Messung in der laufenden App
- [ ] Der sofortige Teil eines Pull Requests (214) ist unter dieser Last in 95 von 100 Fällen nach höchstens einer Sekunde da, der volle Stand nach höchstens fünf.
  - Prüfung: critical · Messung · Nutzer
- [ ] `git status` läuft nur, wenn sich in einem Arbeitsordner etwas geändert hat oder jemand hinsieht, nie mehrfach zugleich für denselben.
  - Prüfung: standard · Unit-Test
- [ ] Die Grenze aus 128 für den Speicher gilt weiter.
  - Prüfung: standard · Messung
- [ ] Bleibt der Hauptthread länger als eine Sekunde blockiert, steht das mit Dauer und Vorgang im Protokoll, ohne Inhalte.
  - Prüfung: standard · Unit-Test

## Comments

- 27.12.2026, Feedback: Schnelle Spur vorgeschlagen, das Profil möglichst bald: Es bremst jede Seite am Handy. Die Zielwerte sind mein Vorschlag. Die Meldung an Agenten könnte später über 311 laufen.
- 27.12.2026, Projektleitung: Freigegeben, erster Platz in der schnellen Spur. Die Zielwerte gelten vorläufig; nach dem Profil dürfen sie mit Begründung angepasst werden.
- 27.12.2026, Projektleitung: Selbst nachgemessen gegen 22:38 Uhr, elf Minuten nach dem Start, nur gelesen: Hauptthread 94 und 77 Prozent in zwei Abschnitten von je 5 s, dazu vier Arbeitsthreads mit je 10 bis 20 Prozent, 1,8 GB Speicher. **Hinweise, noch keine Ursache:**
  - Seit dem Start 20,7 GB gelesen und 6,9 GB geschrieben (`/proc/<pid>/io`). In rund 12 s kamen etwa 180 MB in 140.000 Lesevorgängen dazu, im Schnitt also gut 1 KB: viele kleine Dateien. In der Stichprobe offener Dateien stand am häufigsten der Ordner `.scratch/native-agent-sessions/issues` eines Worktrees unter `Minimap.worktrees`. Zu prüfen: Werden die Tickets aller Worktrees ständig neu gelesen?
  - `native-sessions.json` ist 33 MB groß. Zu prüfen: Wird sie bei jeder kleinen Änderung ganz neu geschrieben? Das könnte die Schreibmenge erklären, belegt ist es nicht; in einer Beobachtung über 12 s änderte sie sich nicht.
  - In denselben 12 s liefen fünfmal `claude agents --json` und `git status` in mindestens sieben Ordnern.
