---
stage: build
---

# 31: Eine Notiz mehreren Personas zuordnen

**What to build:** Notizen an einer Persona oder im Pool anlegen, später zuordnen und ohne Verlust der Quelle wieder lösen.

**Type:** task

**Blocked by:** 30

**Status:** ready-for-agent

Plan: [Research im Studio](../specs/research-im-studio.md) · [Entscheidungen](../spec.md) A6, A8 · R2, R3, R6 · [Klickweg](../prototype/akteure/clickdummy.html#pool)

Für Testdaten Mira und Jan sowie B-02 aus dem Abnahmebeispiel verwenden. Verknüpfungen ausschließlich über stabile IDs.

## Abnahmekriterien

- [ ] Eine direkt bei Mira erfasste Notiz ist unmittelbar im Pool und bei Mira unter derselben ID sichtbar. Der Einstieg im Pool funktioniert weiterhin ohne Persona.
- [ ] B-02 lässt sich Mira und Jan zuordnen. Wiederholtes Zuordnen vervielfacht weder die Quelle noch den Zähler. Die Filter „Alle“, „Ohne Persona“ und je Persona liefern die passenden Ergebnisse.
- [ ] Wird Mira entfernt, behält Jan B-02. Nach dem Lösen der letzten Zuordnung liegt B-02 weiterhin mit unverändertem Wortlaut unter „Ohne Persona“.
- [ ] Nach Umbenennen der Persona bleibt die Verbindung erhalten. Bei fehlender Projektdatei bleibt der lokale Verweis als fehlend erkennbar, kann gelöst werden und verbindet sich bei Rückkehr derselben ID erneut.
- [ ] Ein fehlgeschlagener Speichervorgang zeigt die bisher gültige Zuordnung. Nach erneutem Öffnen bleiben erfolgreiche Änderungen erhalten.
- [ ] Ein Test mit zwei App-Profilen und identischen Projektdateien zeigt nur im erfassenden Profil die Rohnotiz und ihre Verknüpfungen. Die Persona-Dateien bleiben bytegleich.

## Comments

15.12.2026 · Übergabe an den Autopilot nach Prüfung von Umfang, Abhängigkeiten und Abnahmekriterien. Referenz für den Entwurf ist der Clickdummy bei `a092c22d9`.

15.12.2026 · `c0e67fe4b`, `ea960a4cc`, `1fa25789d`, `10bb5c491`. Der Zweig enthielt noch den Testfehler aus 38 (`StudioInterview.test.ts:78 TS2550 Promise.withResolvers`). Im Integrationszweig bestand `npm run check:fast`, ergänzt um 24 gezielte Tests und 7 Vertragstests. · gebaut in Welle 2, Prüfung am Ende.
