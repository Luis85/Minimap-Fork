<script setup lang="ts">
// Der Reiter „Umgebung“ der Begleitfläche einer nativen Session: wo die Session arbeitet und was sie im Hintergrund
// laufen hat. Entwurf, zieht beim Bau nach src/renderer/src/components/sessions/.
import { computed, ref } from 'vue'
import { BookMarked, Bot, Brain, Folder, GitBranch, Laptop, SquareTerminal, StickyNote } from '@lucide/vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import type { EnvironmentFacts, Task } from './model'
import { useEnvironmentTexts } from './texte'

const props = defineProps<{ facts: EnvironmentFacts; tasks: Task[] }>()
const emit = defineEmits<{
  open: [target: 'folder' | 'branch' | 'repository' | 'instructions' | 'memory', name: string]
  add: []
  stop: [task: Task]
}>()
const t = useEnvironmentTexts()

/** Die Liste wächst nicht mit den Einträgen: vier, der Rest hinter „n weitere anzeigen“. */
const limit = 4
const allTrees = ref(false)
const allTasks = ref(false)
const trees = computed(() => (allTrees.value ? props.facts.worktrees : props.facts.worktrees.slice(0, limit)))
const order = { running: 0, failed: 1, stopped: 2, done: 3 } as const
const sorted = computed(() =>
  [...props.tasks].sort((a, b) => order[a.status] - order[b.status] || b.minutes - a.minutes)
)
const shownTasks = computed(() => (allTasks.value ? sorted.value : sorted.value.slice(0, limit)))
const icons = { agent: Bot, shell: SquareTerminal }
</script>

<template>
  <div class="native-environment">
    <section :aria-labelledby="'environment-heading'">
      <h3 id="environment-heading">{{ t.environment }}</h3>
      <ul>
        <li class="row static">
          <Laptop :size="15" aria-hidden="true" /><span class="name">{{ t.local }}</span>
        </li>
        <li>
          <button type="button" class="row" @click="emit('open', 'folder', facts.place.folder.name)">
            <Folder :size="15" aria-hidden="true" /><span class="name" dir="auto"
              >{{ facts.place.folder.name }}<span class="parent"> · {{ facts.place.folder.parent }}</span></span
            >
          </button>
        </li>
        <li v-if="facts.place.branch">
          <button type="button" class="row" @click="emit('open', 'branch', facts.place.branch)">
            <GitBranch :size="15" aria-hidden="true" /><span class="name" dir="auto">{{ facts.place.branch }}</span>
          </button>
        </li>
        <li v-if="facts.place.repository">
          <button type="button" class="row" @click="emit('open', 'repository', facts.place.repository)">
            <BookMarked :size="15" aria-hidden="true" /><span class="name" dir="auto">{{ facts.place.repository }}</span>
          </button>
        </li>
        <template v-for="tree of trees" :key="tree.name">
          <li>
            <button type="button" class="row" @click="emit('open', 'folder', tree.name)">
              <Folder :size="15" aria-hidden="true" /><span class="name" dir="auto">{{ tree.name }}</span>
            </button>
          </li>
          <li>
            <button type="button" class="row" @click="emit('open', 'branch', tree.branch)">
              <GitBranch :size="15" aria-hidden="true" /><span class="name" dir="auto">{{ tree.branch }}</span>
            </button>
          </li>
        </template>
        <li v-if="facts.worktrees.length > limit">
          <button type="button" class="row more" :aria-expanded="allTrees" @click="allTrees = !allTrees">
            {{ allTrees ? t.less : t.more(facts.worktrees.length - limit) }}
          </button>
        </li>
        <li>
          <button
            v-if="facts.instructions"
            type="button"
            class="row"
            @click="emit('open', 'instructions', facts.instructions)"
          >
            <StickyNote :size="15" aria-hidden="true" /><span class="name">{{ t.instructions }}</span
            ><span class="end" dir="auto">{{ facts.instructions }}</span>
          </button>
          <div v-else class="row static">
            <StickyNote :size="15" aria-hidden="true" /><span class="name">{{ t.instructions }}</span>
            <button type="button" class="button quiet add" @click="emit('add')">{{ t.add }}</button>
          </div>
        </li>
        <li v-if="facts.memory">
          <button type="button" class="row" @click="emit('open', 'memory', t.memory)">
            <Brain :size="15" aria-hidden="true" /><span class="name">{{ t.memory }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section v-if="tasks.length" aria-labelledby="tasks-heading">
      <h3 id="tasks-heading">{{ t.tasks }}</h3>
      <ul>
        <li v-for="task of shownTasks" :key="task.id" class="row static task" :data-status="task.status">
          <component :is="icons[task.kind]" :size="15" :aria-label="t.kind[task.kind]" />
          <span class="name" dir="auto" :title="task.title">{{ task.title }}</span>
          <template v-if="task.status === 'running'">
            <span class="end">{{ t.minutes(task.minutes) }}</span>
            <button
              type="button"
              class="button quiet square stop"
              :aria-label="t.stop(task.title)"
              :title="t.stop(task.title)"
              @click="emit('stop', task)"
            >
              <AppIcon name="stop" />
            </button>
          </template>
          <span v-else class="end word">{{ t.status[task.status] }}</span>
        </li>
        <li v-if="tasks.length > limit">
          <button type="button" class="row more" :aria-expanded="allTasks" @click="allTasks = !allTasks">
            {{ allTasks ? t.less : t.more(tasks.length - limit) }}
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.native-environment {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px 8px;
  overflow: auto;
  min-height: 0;
  flex: 1;
}
section + section {
  border-top: 1px solid var(--line);
  padding-top: 14px;
}
h3 {
  margin: 0 8px 6px;
  font-size: var(--text-s);
  font-weight: 500;
  color: var(--muted);
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  height: 32px;
  line-height: 1.2;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--text-m);
  text-align: start;
}
button.row {
  cursor: pointer;
}
button.row:hover {
  background: var(--hover);
}
.row > svg {
  flex: none;
  color: var(--muted);
}
.name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.parent,
.end {
  color: var(--muted);
}
.end {
  flex: none;
  max-width: 40%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-s);
}
.more {
  color: var(--muted);
  padding-inline-start: 8px;
}
.add,
.stop {
  min-height: 0;
  height: 24px;
  font-size: var(--text-s);
}
.stop {
  width: 24px;
  padding: 0;
}
.task[data-status='running'] .name {
  color: var(--text);
}
.task:not([data-status='running']) .name {
  color: var(--muted);
}
</style>
