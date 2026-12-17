<script setup lang="ts">
/**
 * Die Freigaben eines Arbeitsstands (M15, Ticket 54; D19, Spec „Geltungsdauer der
 * Agentenfreigaben“): Sessionfreigaben und dauerhafte Leserechte getrennt, je Agent und Konto,
 * jede einzeln widerrufbar. Ein Widerruf ist endgültig; widerrufene stehen mit ihrem Zustand als
 * Wort darunter. Abschnittsrechte und Bestätigungsregeln bleiben davon unberührt.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextStructureStore } from '../../stores/work-context-structure'
import { formatWhen } from '../../util/format'
import { grantGroups } from '../../work-contexts/sections'
import type { Grant } from '../../../../shared/work-contexts/access'

const props = defineProps<{ id: string }>()

const t = useMessages()
const structure = useWorkContextStructureStore()
const words = computed(() => t.value.workContextStructure.rights)
const scopes = computed(() => {
  const grants = structure.access[props.id]?.grants ?? []
  return [
    { scope: 'session' as const, title: words.value.sessions, groups: grantGroups(grants, 'session') },
    { scope: 'durable' as const, title: words.value.durable, groups: grantGroups(grants, 'durable') }
  ]
})
const who = (grant: Grant): string => `${grant.agent} · ${grant.account}`
</script>

<template>
  <section class="grants">
    <h2>{{ words.grants }}</h2>
    <div v-for="scope in scopes" :key="scope.scope" class="scope" :data-scope="scope.scope">
      <h3>{{ scope.title }}</h3>
      <p v-if="!scope.groups.length" class="notice">{{ words.none }}</p>
      <div v-for="group in scope.groups" :key="`${group.agent}\n${group.account}`" class="account">
        <b>{{ group.agent }} · {{ group.account }}</b>
        <ul>
          <li v-for="grant in group.grants" :key="grant.id">
            <span>
              <template v-if="grant.session">{{ words.session(grant.session) }} · </template>
              {{ words.uses[grant.use] }} · {{ formatWhen(grant.created) }} ·
              <strong>{{ grant.revoked === undefined ? words.states.active : words.states.revoked }}</strong>
            </span>
            <button
              v-if="grant.revoked === undefined"
              type="button"
              class="button small"
              :aria-label="words.revokeFor(who(grant))"
              @click="structure.revoke(id, grant.id)"
            >
              {{ words.revoke }}
            </button>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.grants {
  display: grid;
  gap: 10px;
}

.grants h2,
.grants h3 {
  margin: 0;
}

.grants h2 {
  font-size: var(--text-l);
}

.grants h3 {
  font-size: var(--text-base);
}

.scope,
.account {
  display: grid;
  gap: 6px;
}

.account ul {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.account li {
  display: flex;
  gap: 10px;
  align-items: center;
  color: var(--muted);
  font-size: var(--text-s);
}

.account strong {
  color: var(--text);
  font-weight: inherit;
}
</style>
