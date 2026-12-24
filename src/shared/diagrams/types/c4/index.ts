/**
 * Der Typ `c4`: ein Modell, viele Detailstufen. Elemente und Beziehungen stehen einmal darin, jede Sicht zeigt einen
 * Ausschnitt davon, vom Systemkontext bis zum Code. Gelesen und geprüft wird es wie im Baustein `architecture`.
 */
import * as v from 'valibot'
import { c4Evidence } from '../../../interactions/c4/evidence'
import { c4Findings } from '../../../interactions/c4/findings'
import { c4ModelSchema, type C4Model } from '../../../interactions/c4/model'
import { readC4Model } from '../../../interactions/c4/read'
import { resolveC4View, type C4ResolvedView } from '../../../interactions/c4/resolve'
import { diagramProblem, type DiagramType, type DiagramWords, type OpenDiagram } from '../../diagram-type'
import { formProblem } from '../../form-problem'
import type { Scene } from '../../scene'
import { contextScene } from './context-scene'
import { explained } from './explain'
import { sequenceScene, stepId } from './sequence-scene'
import { tierScene } from './tier-scene'

function sceneOf(model: C4Model, shown: C4ResolvedView, words: DiagramWords): Scene {
  if (shown.view.kind === 'dynamic') return sequenceScene(shown, words)
  // Eine Verbindung auf sich selbst hat im Systemkontext keine Bahn; das andere Layout zeichnet sie.
  const straight = shown.links.every(({ relation }) => relation.from !== relation.to)
  if (shown.view.kind === 'context' && shown.scope && straight) return contextScene(shown, shown.scope, words)
  return tierScene(model, shown, words)
}

function partsOf(shown: C4ResolvedView): string[] {
  return [
    ...shown.elements.map(({ element }) => element.id),
    ...shown.links.flatMap(({ relation, step }) => (step === undefined ? [relation.id] : [relation.id, stepId(step)]))
  ]
}

function opened(model: C4Model): OpenDiagram | undefined {
  const [first, ...rest] = model.views.map(({ id, kind, title }) => ({ id, kind, title }))
  if (!first) return undefined
  const names = new Map(model.elements.map(({ id, label }) => [id, label]))
  return {
    views: [first, ...rest],
    // Ob ein Beleg stimmt, prüft das Kommando am Projekt; „ungeprüft“ wäre hier nur Rauschen.
    hints: c4Findings(model, c4Evidence(model, undefined))
      .filter(({ kind }) => kind !== 'unchecked_path')
      .map(({ kind, target }) => ({ rule: kind, target })),
    sources: [
      ...model.elements.map(({ id, label, source }) => ({ id, label, source })),
      ...model.relations.map(({ id, from, to, label, source }) => ({
        id,
        label: `${names.get(from)} → ${names.get(to)}: ${label}`,
        source
      }))
    ],
    partsOf(viewId) {
      const shown = resolveC4View(model, viewId)
      return shown ? partsOf(shown) : []
    },
    async draw(viewId, { words }) {
      const shown = resolveC4View(model, viewId)
      if (!shown) return diagramProblem('/view', 'unknown_view')
      const { kind, title, environment } = shown.view
      const subtitle =
        environment === undefined ? words.viewKind[kind] : `${words.viewKind[kind]} · ${words.environment(environment)}`
      return { title, subtitle, scene: sceneOf(model, shown, words) }
    }
  }
}

export const c4Diagram: DiagramType = {
  id: 'c4',
  purpose:
    'Structure of a system on many levels of detail from one model: context, container, component, code, plus landscape, dynamic (steps in order) and deployment.',
  rules: [
    'Elements: {id, label, kind, description, technology?, parent?, source?, ref?}. kind: person, system, container (parent system), component (parent container), code (parent component), node, infra (parent node), instance (parent node, ref to the system or container it runs).',
    'container, component, code, node and infra need technology.',
    'source is "path/in/project:line" and proves the element. Leave it out when nothing in the project proves it; the picture then says "assumption".',
    'Relations: {id, from, to, label, protocol, source?}. source is the line that makes the call; without it the line is dashed as an assumption. label is the action in the words of the domain ("sends the invoice"), not "uses".',
    'Views: {id, kind, title, scope?, environment?, members, links}. members and links are ids. Every kind but landscape needs scope: a system for context and container, a container for component, a component for code.',
    'What a view shows of its own level lies directly in its scope: in component the components of that container, in code the code of that component. In dynamic, components are only allowed with their container as scope; with a system as scope show containers.',
    'Reuse the same elements and relations across views, so a story can zoom in without changing names.',
    'In a dynamic view links are the steps in order, and focus can name one as "step:3".',
    'At most 8 parts in a view and 7 participants in a dynamic view; make another view for more. Give the first step, the overview, no focus.'
  ],
  example: {
    elements: [
      { id: 'customer', label: 'Customer', kind: 'person', description: 'Orders goods' },
      { id: 'shop', label: 'Web shop', kind: 'system', description: 'Sells goods', source: 'README.md:1' },
      { id: 'payments', label: 'Payment provider', kind: 'system', description: 'Charges cards' },
      {
        id: 'web',
        label: 'Storefront',
        kind: 'container',
        parent: 'shop',
        technology: 'Vue',
        description: 'Shows goods and takes orders',
        source: 'web/main.ts:1'
      },
      {
        id: 'api',
        label: 'Order API',
        kind: 'container',
        parent: 'shop',
        technology: 'Node.js',
        description: 'Checks and stores orders',
        source: 'api/server.ts:12'
      }
    ],
    relations: [
      { id: 'buys', from: 'customer', to: 'shop', label: 'orders goods', protocol: 'HTTPS' },
      { id: 'charges', from: 'shop', to: 'payments', label: 'charges the card', protocol: 'HTTPS' },
      { id: 'browses', from: 'customer', to: 'web', label: 'puts goods in the cart', protocol: 'HTTPS' },
      {
        id: 'orders',
        from: 'web',
        to: 'api',
        label: 'sends the order',
        protocol: 'JSON over HTTPS',
        source: 'web/main.ts:1'
      },
      { id: 'pays', from: 'api', to: 'payments', label: 'charges the card', protocol: 'HTTPS' }
    ],
    views: [
      {
        id: 'context',
        kind: 'context',
        title: 'Web shop',
        scope: 'shop',
        members: ['customer', 'shop', 'payments'],
        links: ['buys', 'charges']
      },
      {
        id: 'containers',
        kind: 'container',
        title: 'Inside the web shop',
        scope: 'shop',
        members: ['customer', 'web', 'api', 'payments'],
        links: ['browses', 'orders', 'pays']
      },
      {
        id: 'order',
        kind: 'dynamic',
        title: 'Placing an order',
        scope: 'shop',
        members: ['customer', 'web', 'api', 'payments'],
        links: ['browses', 'orders', 'pays']
      }
    ]
  },
  exampleStep: { view: 'containers', focus: ['orders'] },
  open(content, context) {
    const value = { title: context.title, revision: context.revision, ...content }
    const form = v.safeParse(c4ModelSchema, value)
    if (!form.success) return formProblem(c4ModelSchema, form.issues)
    const read = readC4Model(value)
    if ('reason' in read) return explained(read, form.output)
    return opened(read.model) ?? diagramProblem('/views', 'form')
  }
}
