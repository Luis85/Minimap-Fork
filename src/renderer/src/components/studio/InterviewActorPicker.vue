<script setup lang="ts">
import { computed, ref } from 'vue'
import type { InterviewActor } from '../../../../shared/contract/interviews'
import { actors } from '../../studio/interview'
import InterviewMenu from './InterviewMenu.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import AppIcon from '../ui/AppIcon.vue'
import './studio-dialog.css'
import { useMessages } from '../../composables/use-i18n'
import { useInterviewsStore } from '../../stores/interviews'
const store = useInterviewsStore()
const messages = useMessages()
const w = computed(() => messages.value.studio.interview)
const actor = computed(() => store.actor)
const settings = ref(false)
function choose(a: InterviewActor) {
  store.actor = a
  settings.value = false
}
function changeDefault(a: InterviewActor) {
  store.state.defaultActor = a
  store.actor = a
  void store.persist()
}
</script>
<template>
  <div>
    <h1>{{ w.heading }}</h1>
    <div class="actor-choice" data-interview-actor>
      <InterviewMenu :label="w.actor">
        <template #trigger><strong>{{ w.actorName[actor] }}</strong><AppIcon name="down" /></template>
        <button
          v-for="a in actors"
          :key="a"
          role="menuitemradio"
          :aria-checked="actor === a"
          :data-actor="a"
          type="button"
          @click="choose(a)"
        >
          <span class="identity"><strong>{{ w.actorName[a] }}</strong><small>{{ w.role[a] }}</small></span
          ><AppIcon v-if="actor === a" name="check" />
        </button>
        <button role="menuitem" type="button" @click="settings = true">
          <AppIcon name="settings" />{{ w.initiative }}
        </button>
      </InterviewMenu>
      <small>{{ w.role[actor] }}</small>
    </div>
  </div>
  <ModalDialog
    v-if="settings"
    class="modal-dialog studio-dialog"
    return-focus
    :aria-label="w.actor"
    @close="settings = false"
  >
    <header class="dialog-heading">
      <h1>{{ w.actor }}</h1>
      <button class="button quiet" type="button" :aria-label="w.cancel" @click="settings = false">
        <AppIcon name="close" />
      </button>
    </header>
    <div class="fields">
      <div v-for="a in actors" :key="a" class="profile">
        <button type="button" class="button quiet" :data-actor="a" :aria-pressed="actor === a" @click="choose(a)">
          <AppIcon v-if="actor === a" name="check" />{{ w.actorName[a] }} · {{ w.role[a] }}
        </button>
        <button type="button" class="button" :aria-pressed="store.state.defaultActor === a" @click="changeDefault(a)">
          <AppIcon v-if="store.state.defaultActor === a" name="check" />{{ w.defaultActor }}
        </button>
        <label
          >{{ w.initiative
          }}<select v-model="store.state.initiative[a]" @change="store.persist()">
            <option v-for="(name, level) in w.level" :key="level" :value="level">{{ name }}</option>
          </select></label
        >
      </div>
    </div>
  </ModalDialog>
</template>
<style scoped>
h1 {
  font-size: var(--text-xl);
  margin: 0 0 18px;
}
.actor-choice {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 0;
  padding: 4px 0;
  background: none;
  color: var(--text);
  cursor: pointer;
}
.identity {
  display: grid;
  flex: 1;
  gap: 2px;
}
.actor-choice:hover {
  color: var(--accent);
}
.profile {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: space-between;
}
.profile label {
  width: 100%;
  color: var(--muted);
  font-size: var(--text-s);
}
small {
  color: var(--muted);
}
</style>
