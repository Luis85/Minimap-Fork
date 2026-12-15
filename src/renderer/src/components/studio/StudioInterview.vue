<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInterviewsStore } from '../../stores/interviews'
import { actors, toggleChoice } from '../../studio/interview'
import type { InterviewActor, InterviewKey } from '../../../../shared/contract/interviews'
import InterviewDraft from './InterviewDraft.vue'
import InterviewMenu from './InterviewMenu.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import AppIcon from '../ui/AppIcon.vue'
import './studio-dialog.css'
const store = useInterviewsStore()
const talk = computed(() => store.current)
const messages = useMessages()
const w = computed(() => messages.value.studio.interview)
const editor = useTemplateRef('input')
const history = useTemplateRef('history')
const actor = computed(() => talk.value?.actor ?? store.actor)
const settings = ref(false)
const latest = ref<InterviewKey>()
const text = computed({
  get: () => talk.value?.unsent ?? store.first,
  set: (value: string) => {
    if (!talk.value) store.first = value
    else {
      talk.value.unsent = value
      void store.persist()
    }
  }
})
function choose(a: InterviewActor) {
  store.actor = a
  settings.value = false
}
function changeDefault(a: InterviewActor) {
  store.state.defaultActor = a
  store.actor = a
  void store.persist()
}
function submit() {
  latest.value = talk.value?.deep ? undefined : (talk.value?.key ?? 'idea')
  void store.send()
}
function key(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  submit()
}
function choice(item: string) {
  text.value = toggleChoice(text.value, item)
  editor.value?.focus()
}
async function focus() {
  await nextTick()
  editor.value?.focus()
  if (history.value) history.value.scrollTop = history.value.scrollHeight
}
watch(
  [
    () => store.loaded,
    () => talk.value?.id,
    () => talk.value?.turns.length,
    () => talk.value?.question,
    () => store.busy
  ],
  focus,
  { flush: 'post' }
)
onMounted(async () => {
  await store.load()
  await focus()
})
</script>
<template>
  <div class="studio-interview">
    <header class="actions">
      <button type="button" class="button quiet" @click="store.visible = false">{{ w.back }}</button>
      <button v-if="talk" class="button quiet" type="button" @click="store.select()">
        <AppIcon name="plus" />{{ w.newIdea }}
      </button>
    </header>
    <div v-if="!store.loaded" class="status">
      <span v-if="store.error"
        >{{ w[store.error] }} <button type="button" class="button" @click="store.load()">{{ w.retry }}</button></span
      >
      <span v-else>{{ w.loading }}</span>
    </div>
    <div v-else class="conversation" :class="{ started: !!talk }">
      <section class="chat">
        <div v-if="talk" ref="history" class="history" role="log">
          <article v-for="(turn, index) in talk.turns" :key="index" :class="turn.role">
            <b v-if="turn.role === 'actor'">{{ w.actorName[actor] }}</b>
            <p>{{ turn.text }}</p>
          </article>
          <article v-if="talk.question && !talk.deep" class="actor">
            <b v-if="talk.turns.at(-1)?.role !== 'actor'">{{ w.actorName[actor] }}</b>
            <p>{{ talk.question }}</p>
            <label v-for="item in talk.choices" :key="item"
              ><input
                type="checkbox"
                data-interview-choice
                :checked="talk.unsent.split('\n').includes(item)"
                @change="choice(item)"
              />{{ item }}</label
            >
          </article>
        </div>
        <div v-else>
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
        <div v-if="store.saveError" role="alert">
          {{ w.unsaved }} · {{ w[store.saveError] }}
          <button type="button" class="button" @click="store.persist()">{{ w.retry }}</button>
        </div>
        <div v-if="store.busy" role="status">{{ w.busy }}</div>
        <div v-else-if="talk?.pending" role="alert">
          {{ store.error ? w[store.error] : w.pending }}
          <button type="button" class="button" data-interview-retry @click="store.ask()">{{ w.retry }}</button>
        </div>
        <div v-else-if="store.error" role="alert">{{ w[store.error] }}</div>
        <form class="composer" @submit.prevent="submit">
          <textarea
            ref="input"
            v-model="text"
            data-interview-input
            rows="3"
            :aria-label="talk ? w.answer : w.start"
            :placeholder="talk ? w.answer : w.start"
            @keydown.enter="key"
          />
          <div>
            <button
              type="submit"
              class="button"
              :disabled="!text.trim() || !!talk?.pending || !!store.busy"
              data-interview-send
            >
              {{ w.send }}
            </button>
          </div>
        </form>
        <section v-if="!talk && store.state.interviews.length" class="resume">
          <h2>{{ w.resume }}</h2>
          <button
            v-for="item in store.state.interviews"
            :key="item.id"
            data-interview-resume
            type="button"
            @click="store.select(item.id)"
          >
            <span>{{ item.values.title || item.values.idea }}</span><small>{{ w.actorName[item.actor] }}</small>
          </button>
        </section>
      </section>
      <InterviewDraft v-if="talk" :key="talk.id" :talk="talk" :latest="latest" />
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
  </div>
</template>
<style scoped src="./studio-interview.css"></style>
