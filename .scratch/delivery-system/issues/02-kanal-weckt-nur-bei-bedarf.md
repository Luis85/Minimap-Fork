# 02: Der Kanal weckt nur, wenn jemand etwas tun muss

**What to build:** `warten` endet bei Fragen, Aufträgen, Antworten und Lieferungen; reine Informationen zeigt es beim nächsten Lesen gesammelt.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [Delivery System](../spec.md) · Entscheidungen D6

**Anlass:** Am 28.12. lagen nach knapp vier Stunden 248 Nachrichten im Kanal, 122 davon Informationen. Rechnet man je Empfänger, waren es höchstens 374 Zustellungen, davon 232 Informationen. Heute beendet jede davon das Warten und weckt eine Session, die dafür Kontingent verbraucht. Wie viele Sessions tatsächlich gerade warteten, ist nicht gemessen.

**Wo:** `.claude/skills/session-channel/channel.mjs` (`wait`, `show`), `templates/REGELN.md`, `SKILL.md`; in `product-team` die Rollenvorlage der Inbox, die auf `warten` baut.

**Grenzen:** Keine Nachricht geht verloren oder gilt ungelesen als gelesen. Der Absender braucht keine neue Art und keine Dringlichkeit; dringend ist, was als Frage kommt.

**Woran wir die Wirkung sehen:** Der Agile Coach vergleicht nach drei Arbeitstagen, wie oft `warten` je Rolle endete und wie viele Nachrichten dabei kamen.

## Abnahmekriterien

- [ ] Kommt nur eine Information, wartet `warten` weiter; kommt danach eine Frage, zeigt es beide.
  - Prüfung: review · Test mit beiden Reihenfolgen · manual
- [ ] Frage, Auftrag, Antwort und Lieferung an die eigene Rolle beenden `warten` wie bisher.
  - Prüfung: critical · Test je Art · manual
- [ ] Endet `warten` mit der Frist und liegen Informationen vor, nennt es ihre Zahl und den Befehl zum Lesen; sie gelten weiter als ungelesen.
  - Prüfung: critical · Test: danach zeigt `lesen` sie · manual
- [ ] Mit `--alles` endet `warten` auch bei Informationen.
  - Prüfung: standard · Test · manual
- [ ] REGELN.md und SKILL.md sagen in je einem Satz, was weckt und was nicht.
  - Prüfung: review · Lesen beider Dateien · manual

## Comments
