---
stage: build
---

# 47: Umgebungen ohne Fenster: `serve --folder` und Ordner aus Tokens

**What to build:** Ein Kern ohne Fenster bedient die Ordner, die `minimap serve --folder` nennt, und die, für die ein gültiges Client-Token vorliegt, sobald ein Aufruf sie nennt.

**Type:** task

**Blocked by:** 32, 35, 25

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 80

**Anforderungen:** A1, A4

Stand nach Pull Request #351 (agenten-zugriff/25): `placesOf` nimmt schon die Seiten offener Fenster (`registry.environmentPages()`), die zuletzt geöffneten Umgebungen (`opener.recentEnvironments()`) und je Umgebung ihre Worktrees; verdrahtet in `src/main/app/phases/base.ts`. Offen ist ohne Fenster nur noch ein Ordner, der nie in einem Fenster offen war. Den Vergleich in kanonischer Form (Verweise aufgelöst, unter macOS etwa `/tmp`) macht `environmentOfRun` nur für `places.open`. Die Umgebung eines Aufrufers kommt aus seinem Token (`src/main/agent-api/callers.ts`); `--folder` eines Aufrufs ändert sie nicht (`src/shared/agent-api/door-frames.ts`).

**Wartet auf:** Pull Request #351 in `main` (E109, E143)

## Abnahmekriterien

- [x] `minimap serve --folder <Ordner>` (mehrfach möglich) öffnet diese Umgebungen ohne Fenster; `core.status` nennt sie.
  - Prüfung: standard · E2E gegen ein eigenes Profil mit zwei Ordnern · manual
  - Beleg: test · tests/unit/main/app/serve-core.folders.test.ts grün · a082d41061
  - Beleg: test · tests/e2e/eigenschaften/umgebungen-ohne-fenster.e2e.mjs grün unter Linux, im Lauf der Freigabeprüfung · a866c814bf
- [x] Ein Aufruf mit gültigem Client-Token für einen noch nicht offenen Ordner öffnet dessen Umgebung. Ohne gültiges Token öffnet der Kern keinen Ordner.
  - Prüfung: critical · Test: Aufruf mit falschem Token, danach ist keine Umgebung offen · manual
  - Beleg: test · tests/unit/main/app/serve-core.folders.test.ts, tests/unit/main/agent-api/gate.test.ts grün · a082d41061
- [ ] Ohne offene Umgebung antworten nur die Operationen für das ganze Profil; alle anderen mit einem geschlossenen Grund.
  - Prüfung: standard · Test gegen `core.status` und eine Operation eines Ordners · manual
- [x] Die Ordner aus `serve --folder` und aus Client-Tokens sind eine weitere Quelle in `placesOf` (`src/main/agent-api/environment-of.ts`): Eine Session, die der Kern dort startet, bekommt ihr Token je Session, auch wenn kein Fenster offen ist und der Ordner nicht unter den zuletzt geöffneten steht. Sie zählen dabei wie die Umgebungen offener Fenster (`open`), damit der Vergleich in kanonischer Form auch für sie gilt.
  - Prüfung: review · Test mit einem Ordner, der nie in einem Fenster offen war und über einen Verweis erreicht wird: Das Token wird ausgestellt und vom Tor angenommen · manual
  - Beleg: test · tests/unit/main/app/session-token-without-window.platform.test.ts, tests/unit/main/environment/open-without-window.platform.test.ts grün · a082d41061

## Comments

- 2026-12-26 (Belege nachgetragen, P2-1 bis P2-3 der Freigabeprüfung behoben): Kriterien 1, 2 und 4 sind belegt, die Testdateien stehen je Kriterium darüber. Kriterium 3 ist nur für Client-Tokens belegt und bleibt offen; darum bleiben Status und Spalte.
  - **Offen, Kriterium 3:** Für Client-Tokens belegen es `tests/unit/main/app/serve-core.folders.test.ts`, `tests/unit/main/agent-api/gate.test.ts`, `tests/unit/main/environment/open-without-window.platform.test.ts` und `tests/unit/main/quit/folder-work.test.ts`. Bei einem Token je Session prüft das Tor nicht, ob die Umgebung offen ist (`environmentOpen` in `src/main/app/agent-api-wiring.ts`).
  - **Frage an den Nutzer:** Soll Kriterium 3 auch für Tokens je Session gelten? Empfehlung: nein, es gilt für Client-Tokens. Ein Token je Session gilt ohnehin nur für die Umgebung seiner Session. Mit dieser Antwort ist das Kriterium belegt, und das Ticket kann in die Prüfspalte.
  - **P2-1:** Ein ohne Fenster geöffneter Ordner, den es nicht mehr gibt, schließt beim nächsten Aufruf eines Client-Tokens. `core.status` nennt ihn dann nicht mehr, und Operationen der Umgebung antworten `environment-not-open`. Ist der Ordner wieder da, öffnet ihn der nächste Aufruf neu.
  - **Offen bleibt ein solcher Ordner**, solange ihn ein Fenster zeigt, dort noch etwas arbeitet (`src/main/quit/folder-work.ts`) oder er sich nur gerade nicht lesen lässt. Lässt sich nicht feststellen, ob eine Session läuft, zählt das als Arbeit. Erweiterungen nennen keinen Ordner; arbeitet eine, bleibt er auch offen.
  - **P2-2, P2-3:** Läuft der Kern schon, sagt `minimap serve --folder` je Ordner, ob er dort schon offen ist oder nicht geöffnet wurde. `folder-not-found` nennt jeden fehlenden Ordner mit Pfad. Der Rahmen `list` der Tür nimmt dafür wahlweise `folders`.
  - **Grenzen:** Geprüft wird nur beim Aufruf eines Client-Tokens. Bis dahin führt der Kern den Ordner intern weiter.
  - **Nicht geprüft:** Windows und macOS; der E2E-Lauf stammt aus der Freigabeprüfung vor dieser Änderung. Noch kein CI-Lauf dieses Stands.
