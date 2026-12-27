<script setup lang="ts">
/** Der Arbeitsstand eines Chats im Blatt „Mehr zum Chat“ (remote-control/237): öffnen, was es gibt, sonst der Weg dorthin. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import { ChevronRight } from '@lucide/vue'
import type { RemoteAbout } from '../../../../../shared/remote/about'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullNumber } from '../../pulls/pull-words'

const props = defineProps<{
  work: NonNullable<RemoteAbout['work']>
  /** Aus den Änderungen dieses Chats kann jetzt ein Pull Request entstehen. */
  creatable: boolean
}>()
defineEmits<{ open: []; create: [] }>()
const t = useRemoteText()
const note = computed(() => {
  const { pull, state } = props.work
  if (state) return t.value.linked.states[state]
  return pull && pull.number === undefined ? t.value.about.onlyHere : undefined
})
</script>

<template>
  <section>
    <h3>{{ t.about.work }}</h3>
    <button v-if="work.pull" type="button" class="target" @click="$emit('open')">
      <span class="text">
        <small>{{ [pullNumber(work.pull), note].filter(Boolean).join(' · ') }}</small>
        <span>{{ work.pull.title }}</span>
      </span>
      <ChevronRight :size="18" aria-hidden="true" />
    </button>
    <div v-else class="none">
      <span>{{ t.about.noWork }}</span>
      <UButton v-if="creatable" color="neutral" variant="outline" @click="$emit('create')">{{ t.work.create }}</UButton>
    </div>
  </section>
</template>

<style scoped>
section {
  padding: 10px 0;
  border-top: 1px solid var(--line);
}

h3 {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 500;
}

.target,
.none {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 48px;
  font-size: var(--text-m);
}

.target {
  padding: 6px 0;
  color: inherit;
  font-family: inherit;
  text-align: left;
  background: none;
  border: 0;
}

.target > svg {
  flex: none;
  color: var(--muted);
}

.text {
  display: grid;
  min-width: 0;
  overflow-wrap: anywhere;
}

small,
.none > span {
  color: var(--muted);
}

small {
  font-size: var(--text-s);
}
</style>
