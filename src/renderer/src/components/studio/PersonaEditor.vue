<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { usePersonasStore } from '../../stores/personas'
const store = usePersonasStore()
const t = useMessages()
const words = computed(() => t.value.studio.personas)
const common = computed(() => t.value.studio.pool)
const fields = ['name', 'role', 'goal', 'conditions'] as const
</script>
<template>
  <form v-if="store.draft" @submit.prevent="store.save()" @keydown.esc.stop.prevent="store.cancel()">
    <label v-for="field in fields" :key="field">
      {{ words[field] }}
      <input
        v-if="field === 'name' || field === 'role'"
        v-model="store.draft[field]"
        v-bind="{ ['data-persona-' + field]: '' }"
        required
        maxlength="4000"
        :disabled="store.pending"
      />
      <textarea
        v-else
        v-model="store.draft[field]"
        v-bind="{ ['data-persona-' + field]: '' }"
        rows="3"
        required
        maxlength="4000"
        :disabled="store.pending"
      />
    </label>
    <template v-if="store.release">
      <label
        >{{ words.assumption
        }}<textarea
          v-model="store.release.assumption"
          maxlength="4000"
          data-persona-assumption
          :disabled="store.pending"
        />
      </label>
      <label
        >{{ words.confidence
        }}<select v-model="store.release.confidence" data-persona-confidence :disabled="store.pending">
          <option v-for="(label, key) in words.levels" :key="key" :value="key">{{ label }}</option>
        </select></label
      >
      <label
        >{{ words.rationale
        }}<textarea
          v-model="store.release.rationale"
          required
          maxlength="4000"
          data-persona-rationale
          :disabled="store.pending"
        />
      </label>
      <p class="quiet">{{ words.preview }}</p>
    </template>
    <p v-else class="quiet">{{ words.shared }}</p>
    <div class="actions">
      <button type="submit" class="button primary" :disabled="!store.canSave" data-persona-save>
        {{ store.pending ? common.saving : store.release ? words.publish : common.save }}
      </button>
      <button type="button" class="button" :disabled="store.pending" data-persona-cancel @click="store.cancel()">
        {{ store.release ? words.discard : common.cancel }}
      </button>
    </div>
  </form>
</template>
<style scoped>
form,
label {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
form {
  gap: 12px;
}
.quiet {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
