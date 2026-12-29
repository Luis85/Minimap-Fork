<script setup lang="ts">
/** Ob die Chats eines Projekts Berichte anlegen dürfen; ändern darf es ein Gerät mit dem Recht für Freigaben. */
import UButton from '@nuxt/ui/components/Button.vue'
import type { RemotePageList } from '../../../../../shared/remote/pages'
import type { PageProblem } from '../../api/pages'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{
  project: RemotePageList['projects'][number]
  changeable: boolean
  locked: boolean
  problem: PageProblem | undefined
}>()
defineEmits<{ allow: [on: boolean] }>()
const t = useRemoteText()
</script>

<template>
  <div class="flex min-h-14 flex-wrap items-center gap-x-3 px-3">
    <span class="min-w-0 flex-1">
      <span class="block text-[15px] font-semibold wrap-anywhere">{{ project.name }}</span>
      <span class="block text-sm text-muted">{{ project.access === 'on' ? t.reports.on : t.reports.off }}</span>
    </span>
    <UButton
      v-if="changeable"
      color="neutral"
      variant="outline"
      class="min-h-11"
      :disabled="locked"
      :aria-label="`${project.access === 'on' ? t.reports.revoke : t.reports.allow}: ${project.name}`"
      @click="$emit('allow', project.access !== 'on')"
    >
      {{ project.access === 'on' ? t.reports.revoke : t.reports.allow }}
    </UButton>
    <p v-if="problem" role="alert" class="m-0 w-full text-sm text-error">{{ t.reports.problem[problem] }}</p>
  </div>
</template>
