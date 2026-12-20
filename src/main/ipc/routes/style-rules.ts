/**
 * Anfragen zur Übergabe der Designregeln einer Stilauswahl (agent-driven-interactions/48): Es zählt nur die Umgebung
 * des Fensters mit ihren Worktrees, wie im App-Rahmen; eine Frage einer anderen Umgebung ist `unauthorized`, ohne zu
 * verraten, ob es sie gibt. Ins Studio geht der Entwurf nur in die Ablage der Umgebung des Fensters (S8).
 */
import * as v from 'valibot'
import { styleRules } from '../../../shared/contract/style-rules'
import { refuse } from '../../../shared/interactions/reasons'
import type { StyleRules } from '../../interaction-frame'
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'
import { ownedInteractions, type OwnedParts } from './interaction-owned'

const environmentSchema = v.pipe(v.string(), v.nonEmpty(), v.brand('AbsolutePath'))

interface StyleRulesRouteParts extends OwnedParts {
  rules: StyleRules
}

export function routeStyleRules(router: AppRouter, parts: StyleRulesRouteParts): Disposable {
  const owned = ownedInteractions(parts)
  return router.area(styleRules, {
    preview: ({ interactionId, version, target }, sender) => {
      const interaction = owned(sender, interactionId)
      return interaction ? parts.rules.preview(interaction, version, target) : refuse('unauthorized')
    },
    handOver: ({ interactionId, version, target, fileVersion }, sender) => {
      const interaction = owned(sender, interactionId)
      const environment = v.safeParse(environmentSchema, parts.registry.environmentOf(sender)?.path)
      if (!interaction || !environment.success) return refuse('unauthorized')
      return parts.rules.handOver(interaction, { version, target, fileVersion }, environment.output)
    }
  })
}
