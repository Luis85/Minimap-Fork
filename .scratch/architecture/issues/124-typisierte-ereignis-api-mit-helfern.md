# 124: Typisierte Ereignis-API mit Helfern

**What to build:** Ein Ereignis abonnieren und erklären ist für Kern- und Nutzer-Erweiterungen gleich leicht: `events.on(name, handler)` vervollständigt Namen und kennt die Nutzlast, `events.once` und ein Filter `where` sind dabei, und `defineEvents()` erklärt Ereignisse in derselben Form für `definePlugin` und das Manifest.

**Type:** task

**Blocked by:** 123, erweiterungen/19, erweiterungen/25

**Status:** needs-triage

Plan: [Ereignisse je Erweiterung, Workflows und Git](../specs/ereignisse-workflows-git.md) (E4), `src/shared/extension-api/api.ts`, `src/shared/contract/events/subscribe.ts`, erweiterungen/16 (Kriterium 1 offen).

## Entscheidungen

Vorschlag, bei der Triage zu bestätigen.

- `where` ist ein Objekt aus Feldern der Nutzlast mit Gleichheit (`{ environment, to: 'verify' }`). Es ist Daten, keine Funktion: Derselbe Filter dient den Workflow-Auslösern (129) und lässt sich über die Prozessgrenze schicken. Ein Feld mit Pfad-Kennung nimmt dazu ein Präfix (`{ ticket: { prefix: '.scratch/git/' } }`).
- `events.on` gibt das Abmelden zurück und endet mit dem `Scope` der Erweiterung.
- `defineEvents({ 'message-received': { summary, payload: { … } } })` setzt den Namen aus der `id` der Erweiterung zusammen; Autoren schreiben den Bereich nicht selbst.

## Abnahmekriterien

- [ ] Haupt- und Renderer-Teile von Kern- und Nutzer-Erweiterungen haben dieselben `events.on`, `once` und `since`. Ein falscher Name oder ein falsches Feld in `where` ist ein Typfehler.
  - Prüfung: standard · Typtests (`expectTypeOf`) für Kern- und Nutzer-Probe · manual
- [ ] `where` filtert im Kern vor dem Versand, sodass ein gefiltertes Abo keine fremden Ereignisse über die Verbindung bekommt. Quittung und Gegendruck bleiben gleich.
  - Prüfung: review · Unit-Test: Abo mit Filter auf einer Verbindung über Rahmen bekommt nur Passendes · manual
- [ ] `defineEvents` erzeugt für eine Kern-Erweiterung und für ein Manifest dieselben Einträge; die Vorlage „Neue Erweiterung“ nutzt es.
  - Prüfung: standard · Unit-Test vergleicht beide Formen; Gerüst der Vorlage baut · manual
- [ ] erweiterungen/16, Kriterium 1 ist mit diesem Ticket erfüllt (Kommentar dort).
  - Prüfung: review · Haupt-Teil einer Kern-Erweiterung abonniert `ticket.moved` über `api.events` · manual

## Comments
