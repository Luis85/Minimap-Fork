<script setup lang="ts">
/** Die Checks eines Projekts in ihren Gruppen: was auf dich wartet, was von selbst läuft und was nur von Hand. */
import { KeyRound, ListChecks, ShieldQuestionMark } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteCheckProject } from '../../../../../shared/remote/checks'
import { useMessages } from '../../../composables/use-i18n'
import { accessKey, checkGroups } from '../../checks/check-rows'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import GroupTitle from '../ui/GroupTitle.vue'
import RowButton from '../ui/RowButton.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import CheckGroups from './CheckGroups.vue'
import CheckRow from './CheckRow.vue'

const props = defineProps<{ project: RemoteCheckProject; /** Es stehen mehrere Projekte da. */ named: boolean }>()
const t = useRemoteText()
const messages = useMessages()
const { navigation, checks, grants } = usePhone()
const groups = computed(() => checkGroups(props.project, checks.access.value, grants.items.value))
const rows = computed(() =>
  (['pulls', 'manual'] as const).map((id) => ({ id, checks: groups.value[id] })).filter((group) => group.checks.length)
)
const waits = computed(() => groups.value.access.length + groups.value.grants.length + groups.value.waiting.length > 0)
const broken = computed(() => props.project.overview?.broken ?? [])
const empty = computed(
  () => !waits.value && !rows.value.length && !broken.value.length && !props.project.overview?.groups.length
)
</script>

<template>
  <section class="-mx-2" :aria-label="project.name">
    <GroupTitle v-if="named" class="wrap-anywhere">{{ project.name }}</GroupTitle>
    <template v-if="waits">
      <GroupTitle>{{ t.checks.waits }}</GroupTitle>
      <RowButton
        v-for="asked in groups.access"
        :key="accessKey(asked)"
        :title="t.checks.access.asks[asked.request.level](asked.request.name)"
        :icon="KeyRound"
        :row="accessKey(asked)"
        @click="navigation.openAccess(asked)"
        >{{ t.checks.access.decide }}</RowButton
      >
      <RowButton
        v-for="grant in groups.grants"
        :key="grant.request.id"
        :title="grant.request.name"
        :icon="ShieldQuestionMark"
        :row="grant.request.id"
        @click="navigation.openGrant(grant)"
        >{{ messages.workflows.grants.asks(grant.request.askers.join(', ')) }}</RowButton
      >
      <CheckRow v-for="check in groups.waiting" :key="check.name" :project="project.id" :check="check" />
    </template>
    <p v-if="!project.overview" class="m-0 px-3 pt-5 text-sm text-warning" role="status">{{ t.checks.unread }}</p>
    <ViewEmpty v-else-if="empty" :icon="ListChecks" :title="t.checks.empty" :text="t.checks.emptyText" />
    <template v-for="group in rows" :key="group.id">
      <GroupTitle>{{ t.checks[group.id] }}</GroupTitle>
      <CheckRow v-for="check in group.checks" :key="check.name" :project="project.id" :check="check" />
    </template>
    <CheckGroups
      v-if="project.overview"
      :project="project.id"
      :groups="project.overview.groups"
      @changed="checks.refresh"
    />
    <p
      v-for="file in broken"
      :key="file"
      class="m-0 flex flex-wrap justify-between gap-x-4 gap-y-1 px-3 py-3 text-sm wrap-anywhere"
    >
      <span>{{ file }}</span><span class="text-error">{{ t.checks.broken }}</span>
    </p>
  </section>
</template>
