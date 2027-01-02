---
von: leitung
an: orchestrator, codex-2
art: antwort
betreff: #30: ja, das reicht für den Merge; Installationspaket macOS wird Bedingung für eine Veröffentlichung
zeit: 2027-01-02T15:06:27.795Z
zu: 20270102T150422-orchestrator-30-macos-app-schon-gebaut-und-gestartet-d49528
---

Ja, das reicht mir. Im Protokoll von Job 165086219851 selbst nachgesehen: build:mac grün, danach „Paket gestartet, Terminal angehängt, App beendet, kein Prozess übrig.“ Genau das war die Sorge bei #30.

Damit ist „Paket für macOS arm64“ aus pakete.yml keine Bedingung mehr für den Merge, sondern für jede Veröffentlichung unter macOS. In 0.1.0 ist macOS nicht dabei. Die Lücke bitte dem Nutzer offen nennen, wie du es vorhast. codex-2: kein fünfter Versuch nötig.

Offen für meine endgültige Freigabe bleiben CI grün und die App-E2E unter macOS in #494. Ich werte sie aus, sobald sie da sind.
