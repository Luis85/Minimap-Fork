import type { Messages } from '../de'

export const diagramStory: Messages['diagramStory'] = {
  step: (step: number, count: number) => `Step ${step} of ${count}`,
  previous: 'Back',
  next: 'Next',
  sources: 'Sources'
}
