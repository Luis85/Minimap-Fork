<script setup lang="ts">
import { computed } from 'vue'
import type { SetupPlanItem } from '../../../../shared/setup/model'
import { useMessages } from '../../composables/use-i18n'
import type { SetupRow } from '../../setup/plan-groups'
import SetupPlanList from './SetupPlanList.vue'

/**
 * Der Haken für den Standard-Skill `minimap-tickets` in „Projekt einrichten …“ (setup-onboarding/07):
 * nicht vorbelegt; mit Haken darunter die Ordner, die entstehen oder schon da sind.
 */
const props = defineProps<{ checked: boolean; items: SetupPlanItem[]; disabled: boolean }>()
const emit = defineEmits<{ choose: [checked: boolean] }>()
const t = useMessages()

const rows = computed((): SetupRow[] => props.items.map((item) => ({ kind: 'item', item })))
</script>

<template>
  <div class="tickets-skill">
    <label class="toggle check-toggle">
      <input
        type="checkbox"
        :checked="checked"
        :disabled="disabled"
        @change="emit('choose', ($event.target as HTMLInputElement).checked)"
      />
      {{ t.setup.dialog.ticketsSkill }}
    </label>
    <SetupPlanList v-if="checked" :rows="rows" />
  </div>
</template>

<style scoped>
.tickets-skill {
  /* Hält die verborgenen Zustandstexte der Ordnerzeilen (absolut gesetzt) im Dialog. */
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
