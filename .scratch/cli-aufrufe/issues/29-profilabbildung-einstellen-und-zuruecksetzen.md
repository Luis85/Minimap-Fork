# 29: Abbildung der Berechtigungsprofile einstellen und zurücksetzen

**What to build:** Abweichungen der Profilabbildung je Weg und Profil in `cli-calls.json` (`paths.<weg>.profiles`), mit Zurücksetzen je Wert, je Profil und „Alle zurücksetzen“; `read-only` und die vom Protokoll geprüften Werte bleiben fest.

**Type:** task

**Blocked by:** 08, 28

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Schema `profiles` in `cli-calls.json`, Valibot, Rückfall auf Vorgaben, `cli-calls.invalid` im Protokoll.
  - Prüfung: standard · Tests mit kaputter Datei · manual
- [ ] `read-only` ist nicht einstellbar (Q16): jede Abweichung darauf, auch eine, die in `read-only` Schreiben erlaubt (Schreibwerkzeug, `allow`, anderer Modus als Plan/`default`, Sandbox), ergibt `flag-locked`, ebenso eine Abweichung eines vom Protokoll geprüften Werts (Codex-RPC) oder des Werkzeugangebots von Ollama (nur lesend).
  - Prüfung: standard · Tests je Fall · manual
- [ ] Eine Abweichung, die ein Profil lockert, trägt die Zeile mit der Folge; die Warnung bei `full` bleibt, gleich welche Abweichung.
  - Prüfung: standard · Test der Vorschau und der Texte · manual
- [ ] Die Regel `readOnly` der Umgebung (`provider-policy.ts:41-53`) und die festen `read-only` der Inbox und des Studios wirken unverändert.
  - Prüfung: standard · Tests der Regeln und der Inbox grün · manual
- [ ] Schreiben nur aus dem Fenster; eine Änderung wirkt auf den nächsten Start.
  - Prüfung: review · Test des Vertrags je Art der Verbindung · manual

## Comments
