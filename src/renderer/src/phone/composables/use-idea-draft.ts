/** Der Entwurf einer Idee neben ihrem Gespräch: ob er vollständig ist, sein Draft-PR und dessen Zeile im Backlog. */
import { computed, type Ref } from 'vue'
import type { RemoteRow, RemoteView } from '../../../../shared/remote'
import { isComplete, isEmpty } from '../../../../shared/remote/draft'
import { useConnection } from './use-connection'
import { usePublish } from './use-publish'
import { usePulls } from './use-pulls'

interface IdeaDraft {
  view: Readonly<Ref<RemoteView | undefined>>
  /** Der Entwurf steht statt des Gesprächs da. */
  shows: Readonly<Ref<boolean>>
  /** Gerade geht etwas an den Rechner, oder er fehlt. */
  locked: Readonly<Ref<boolean>>
}

export function useIdeaDraft(session: () => RemoteRow, { view, shows, locked }: IdeaDraft) {
  const { device } = useConnection()
  const publication = usePublish(session().id, () => view.value?.publication)
  const { number, problem, running } = publication
  const complete = computed(() => {
    const { draft, control, requests } = view.value ?? {}
    return !!draft && !(control && requests?.length) && isComplete(draft)
  })
  /** Beim Entwurf immer, sonst nur, wenn etwas schiefging. */
  const publishes = computed(() => !!view.value?.publication && (shows.value || !!problem.value))
  // Solange der Entwurf offen ist, gleicht der Rechner dafür mit GitHub ab.
  const { list, refresh: readPulls } = usePulls(() => !!number.value && shows.value && device.value.pulls)
  const pull = computed(() =>
    list.value?.rows.find((row) => row.number === number.value && row.project === session().project)
  )
  const unpublishable = computed(() => {
    const draft = view.value?.draft
    return !draft || isEmpty(draft) || locked.value || view.value?.status === 'running'
  })
  /** Übergeben lässt sich nur, was auf GitHub den letzten Stand hat. */
  const handable = computed(() => shows.value && !!number.value && !problem.value && !running.value)
  return { publication, number, complete, publishes, pull, readPulls, unpublishable, handable }
}
