<script setup lang="ts">
/**
 * „Mit Ticket oder Feature verknüpfen“: je Feature dieses Ordners das Feature
 * selbst (sessions/54) und seine offenen Tickets. Ein Klick verknüpft; Enter
 * im Filter nimmt den ersten Treffer. Hängt die Session schon, heißt der
 * Dialog „Verknüpfung ändern“ und nennt jede Verknüpfung mit „Lösen“
 * (sessions/55); ein Klick stellt eine weitere daneben, gelöst wird nur, was
 * man löst (remote-control/536). Die Spalte eines Tickets bleibt
 * (`writes.relinkSession`).
 */
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { workingIds } from '../../../../shared/workflow/board'
import { useMessages } from '../../composables/use-i18n'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { useWorkflowWritesStore } from '../../stores/workflow-writes'
import { anyLinkable, firstLinkable, linkGroups, sessionOwners } from '../../workflow/link-ticket'
import { featureTitle } from '../../workflow/ticket-view'
import type { BoardLink } from '../../sessions/dialog-preset'
import WorkflowDialog from './WorkflowDialog.vue'
import LinkGroupList from './LinkGroupList.vue'
import type { SessionId } from '../../../../shared/brands'
import type { Ticket } from '../../../../shared/workflow/model'

const props = defineProps<{ sessionId: SessionId }>()
const emit = defineEmits<{ close: [] }>()

const board = useWorkflowStateStore()
const writes = useWorkflowWritesStore()
const t = useMessages()
const query = ref('')
const busy = ref(false)

/** Je Feature, das nicht eingestellt ist, das Feature selbst und seine offenen Tickets nach Nummer. */
const groups = computed(() => linkGroups(board.features, board.tickets, props.sessionId, query.value))
const anyOpen = computed(() => anyLinkable(board.features))

/** Der Titel des Tickets und, wenn die Session unter einer dieser IDs daran arbeitet, auch das. */
const detailOf = (found: Ticket, ids: readonly SessionId[]): string =>
  [found.title, ...(workingIds(found).some((id) => ids.includes(id)) ? [t.value.workflow.links.working] : [])].join(
    ' · '
  )

/** Wo die Session jetzt hängt, als „Alpha #02“ mit dem Titel des Tickets oder „Alpha“, und ob sie daran arbeitet. */
const current = computed(() => {
  const ids = writes.linkIdsOf(props.sessionId)
  return sessionOwners(ids, board.tickets, board.features).map((owner) => {
    if ('feature' in owner)
      return { place: owner, key: `feature ${owner.feature}`, name: featureTitle(board.features, owner.feature) }
    const found = board.tickets.find(({ path }) => path === owner.path)
    return {
      place: owner,
      key: owner.path,
      name: found ? `${featureTitle(board.features, found.feature)} #${found.number}` : owner.path,
      detail: found && detailOf(found, ids)
    }
  })
})

async function once(write: () => Promise<boolean>): Promise<void> {
  if (busy.value) return
  busy.value = true
  try {
    await write()
  } finally {
    busy.value = false
  }
}

const linkTo = (target: BoardLink): Promise<void> =>
  once(() => writes.relinkSession(props.sessionId, target).finally(() => emit('close')))
const list = useTemplateRef('list')
/** Der Dialog bleibt offen: Es kann mehr als eine zu lösen sein. Der Fokus geht zur nächsten, ohne eine zum Filter. */
async function release(place: BoardLink, at: number): Promise<void> {
  // Mit der letzten Verknüpfung verschwindet auch die Liste.
  const form = list.value?.closest('form')
  await once(() => writes.relinkSession(props.sessionId, undefined, place))
  await nextTick()
  const next = form?.querySelectorAll<HTMLElement>('button.unlink')[at]
  const field = next ?? form?.querySelector<HTMLElement>('input.filter')
  field?.focus()
}
const link = (path: string): Promise<void> => linkTo({ path })
const linkFeature = (id: string): Promise<void> => linkTo({ feature: id })

function linkFirst(): void {
  const first = firstLinkable(groups.value)
  if (first?.kind === 'feature') void linkFeature(first.id)
  else if (first) void link(first.path)
}
</script>

<template>
  <WorkflowDialog
    :title="current.length ? t.workflow.links.changeTitle : t.workflow.links.pickTitle"
    @close="emit('close')"
    @submit="linkFirst"
  >
    <ul v-if="current.length" ref="list" class="current">
      <li v-for="({ place, key, name, detail }, at) in current" :key="key">
        <span>
          <span class="name">{{ name }}</span>
          <small v-if="detail">{{ detail }}</small>
        </span>
        <button
          type="button"
          class="button quiet unlink"
          :aria-label="t.workflow.links.unlinkFrom(name)"
          :disabled="busy"
          @click="release(place, at)"
        >
          {{ t.workflow.links.unlink }}
        </button>
      </li>
    </ul>
    <p class="hint">{{ t.workflow.links.pickHint }}</p>
    <LinkGroupList
      v-model:query="query"
      :groups="groups"
      :any-open="anyOpen"
      :busy="busy"
      status
      @feature="linkFeature"
      @ticket="link"
    />
    <template #actions>
      <button type="button" class="button quiet" @click="emit('close')">
        {{ t.sessionDialogs.cancel }} <kbd>Esc</kbd>
      </button>
    </template>
  </WorkflowDialog>
</template>

<style scoped>
.current {
  max-height: 12em;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.current li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.current span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.current small {
  display: block;
  color: var(--muted);
  font-size: 12px;
}
</style>
