# 470: Nudges wecken eine Session in festem Abstand mit einem eigenen Text

**What to build:** An jeder Session legt der Nutzer einen oder mehrere Nudges an: einen Abstand, etwa 30 Minuten, und einen Text. Ist die Zeit abgelaufen, bekommt der Agent den Text als Auftrag, danach beginnt sie von vorn. Jeder Nudge lässt sich ändern, pausieren und löschen.

**Type:** task

**Status:** needs-triage

Meldung: FB-169 · Verwandt: 139 (täglich wecken, Wiedervorlage), 138 (Ereignisse abonnieren), 124 (Weckung durch eine Datei), 365 und 369 (dasselbe am Server), 450 (laufenden Turn steuern), native-agent-sessions/30 (wiederkehrende Prüfungen), routinen (Pflichten eines Projekts, laufen nicht von selbst)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Ich möchte an einer Sessions „Nudges“ konfigurieren können die einen Agenten nach Ablauf einer eingestellten Zeit periodisch mit einem editierbaren Prompt wecken“

**Nutzen:** Ein Agent bleibt an einer langen Aufgabe dran, ohne dass jemand immer wieder „mach weiter“ schreibt.

## Befund

**Belegt** (nur gelesen, 30.12.2026):

- Der Mensch kann heute eine tägliche Uhrzeit mit Text festlegen („Mehr zum Chat → Täglich wecken“, 139). Einen Abstand in Minuten oder Stunden gibt es nicht, und je Chat nur eine Uhrzeit (`DailyWake` in `src/main/ports/chat-wakes.ts`).
- Der Agent kann sich selbst nur einmalig wieder vorlegen (`chat_schedule`).
- Alles Wecken läuft über `src/main/device-sessions/wakes.ts`: Es wartet, bis der Chat frei ist, lässt Nachrichten des Menschen vor und fasst mehrere Anlässe zusammen. Nudges können dort ein weiterer Anlass sein.
- Weckungen nach Zeit und durch Abos halten nach 30 in 24 Stunden an, bis ein Mensch schreibt (`MOST_A_DAY` in `wake-limits.ts`). Ein Nudge alle 15 Minuten wäre nach 7,5 Stunden am Ende.
- Endete der letzte Lauf nicht mit einer Antwort, weckt nichts mehr, bis ein Mensch schreibt (`brokenOff`).

## Entscheidung

Der Nutzer am 30.12.2026 („accepted“ zur Empfehlung): Die Zeit zählt seit der letzten Aktivität im Chat. Ein Nudge kommt nur, wenn so lange nichts passiert ist. Ein fester Takt ist verworfen.

## Annahmen

- Abstand von 5 Minuten bis 24 Stunden, wie bei der Wiedervorlage. Bis zu fünf Nudges je Session.
- Die Tagesgrenze von 30 bleibt für alles, was der Agent selbst einrichtet. Für Nudges legt der Mensch das Ende selbst fest: nach einer Anzahl, zu einer Uhrzeit oder nie. Vorgabe: nach 10 Nudges ohne Nachricht eines Menschen. Auch bei „nie“ gilt eine Obergrenze je Session und Tag über alle Nudges zusammen, Vorgabe 50, sichtbar und einstellbar. Nudges und die Tagesgrenze des Agenten zählen getrennt.
- Nudges richtet nur der Mensch ein. Der Agent sieht sie, ändert sie aber nicht.
- „Täglich wecken“ geht in derselben Liste auf, damit es nur einen Ort fürs Wecken nach Zeit gibt.

## Abnahmekriterien

- [ ] Unter „Mehr zum Chat“ und am Rechner legt der Nutzer Nudges an, ändert Abstand und Text, pausiert und löscht sie. Der Name „Nudges“ steht auch in der deutschen Oberfläche.
  - Prüfung: standard · Komponententest, Handy und Rechner · Nutzer
- [ ] Ist seit der letzten Aktivität im Chat der eingestellte Abstand vergangen, bekommt der Agent genau den eingestellten Text. Jede Nachricht und jeder Lauf stellt die Zeit zurück; nach dem Lauf des Nudges beginnt sie neu. Eine Änderung am Text gilt ab dem nächsten Nudge.
  - Prüfung: critical · Unit-Test mit gestellter Uhr · manual
- [ ] Arbeitet der Agent, wartet eine Freigabe oder Frage auf den Menschen oder liegt eine Nachricht des Menschen in der Warteschlange, geht kein Nudge ab. Aufgelaufene Nudges werden nie nachgeholt, höchstens einer.
  - Prüfung: critical · Unit-Test je Fall · manual
- [ ] Ein Nudge gibt dem Agenten keine Rechte, die er in dieser Session nicht schon hat, und beantwortet keine Freigabe.
  - Prüfung: critical · Unit-Test · manual
- [ ] Die Obergrenze je Session und Tag zählt alle Nudges zusammen und gilt auch bei „nie“. Nudges verbrauchen die Tagesgrenze des Agenten nicht, und umgekehrt.
  - Prüfung: critical · Unit-Test mit mehreren Nudges · manual
- [ ] Ist der letzte Lauf sicher gescheitert, etwa weil die Verbindung zum Anbieter abriss, versucht es der nächste Nudge noch einmal. Nach zwei Fehlern hintereinander halten die Nudges an.
  - Prüfung: critical · Unit-Test · manual
- [ ] Ist der Ausgang des letzten Laufs offen, geht kein Nudge ab, damit keine Arbeit doppelt läuft.
  - Prüfung: critical · Unit-Test · manual
- [ ] Am eingestellten Ende, an der Obergrenze, nach zwei Fehlern, bei offenem Ausgang oder am Nutzungslimit des Anbieters halten die Nudges an. Der Chat nennt den Grund und bietet „Weiter“ an.
  - Prüfung: critical · Unit-Test je Grund · manual
- [ ] Im Verlauf ist ein Nudge als solcher zu erkennen und nicht mit einer Nachricht des Menschen zu verwechseln.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Übersicht der Sessions zeigt, welche Session aktive Nudges hat; im Chat steht, wann der nächste kommt.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Beim Anlegen steht dabei, wie viele Läufe das höchstens am Tag sind, weil jeder Nudge Nutzung verbraucht.
  - Prüfung: standard · Komponententest · manual
- [ ] Nudges überstehen Neustart, Ruhezustand und den Wechsel zwischen App und Server; keiner geht doppelt ab. Archivieren oder Beenden der Session hält sie an.
  - Prüfung: critical · Test mit Neustart und beiden Freigaben · manual
- [ ] Ein bestehendes „Täglich wecken“ bleibt mit Uhrzeit und Text erhalten.
  - Prüfung: critical · Test mit gespeichertem Stand · manual

## Comments

- 30.12.2026, Feedback: Angelegt.
- 30.12.2026, Feedback: Obergrenze bei „nie“ und Verhalten nach Fehlern nach den Vorgaben der Projektleitung ergänzt. Einordnung 0.1.2.
- 30.12.2026, Feedback: Der Nutzer hat Einordnung und Zeitzählung bestätigt.
