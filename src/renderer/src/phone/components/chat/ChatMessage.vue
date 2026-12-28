<script setup lang="ts">
/** Eine Nachricht wie im Chat der App: Antworten als Markdown, deine Aufträge (ohne `author`) rechts im Wortlaut. */
import { FileText, Image } from '@lucide/vue'
import type { SentMention } from '../../mentions-store'
import { useRemoteText } from '../../composables/use-remote-text'
import CopyAnswer from './CopyAnswer.vue'
import MessageText from './MessageText.vue'
import MessageTime from './MessageTime.vue'
import SentImage from './SentImage.vue'
import SentMentions from '../mentions/SentMentions.vue'
import PageText from '../pages/PageText.vue'

defineProps<{
  text: string
  author?: string | undefined
  /** Wann der Agent sie bekam oder begann; ohne steht nichts da. */
  at?: number | undefined
  /** Eine weitere Antwort desselben Agenten: Der Name ist nur noch vorgelesen. */
  follows?: boolean
  /** Der Agent schreibt noch daran; kopieren lässt sie sich erst danach. */
  grows?: boolean
  /** Das Ergebnis eines Auftrags: Darunter steht, was noch damit geht. */
  closes?: boolean
  /** Dein Text ist noch unterwegs. */
  pending?: boolean
  /** Sie wartet auf das Ende des Laufs. */
  waits?: boolean
  /** So viele Bilder trägt deine Nachricht. */
  images?: number | undefined
  /** Der Chat und der Auftrag, unter denen der Rechner sie zeigen kann. */
  sent?: { session: string; turn: string } | undefined
  /** Die Bilder selbst, solange die Nachricht unterwegs ist. */
  previews?: readonly string[] | undefined
  /** Die Namen ihrer Dateien. */
  files?: readonly string[] | undefined
  /** Ihre Einträge aus Minimap. */
  mentions?: readonly SentMention[] | undefined
  /** Sie steht im Verlauf: Dann öffnet ein Tipp sie. */
  recorded?: boolean
  /** Ihre Stelle im Verlauf; dorthin führt „Zurück“ von einem Verweis darin. */
  place?: number | undefined
}>()
/** Was mit einem Ergebnis noch geht; `state`: wie es um deine Nachricht steht, in der Zeile des Knopfs zum Kopieren. */
defineSlots<{ default?(): unknown; state?(): unknown }>()
const t = useRemoteText()
</script>

<template>
  <div class="message" :class="{ own: !author, follows, pending, waits }">
    <div class="head" :class="{ 'visually-hidden': !author || follows }">
      <h2 class="author">{{ author ?? t.you }}</h2>
      <MessageTime v-if="author && at !== undefined" :at="at" :spoken="follows" />
    </div>
    <div v-if="author" class="body">
      <CopyAnswer v-if="!closes && !grows" class="beside" :text="text" bare />
      <!-- Der Platz des Knopfs bleibt, wächst sie noch oder ist sie das Ergebnis: Sonst bräche ihr Text neu um. -->
      <span v-else class="beside place" />
      <MessageText :text="text" :grows="grows" :place="place" />
    </div>
    <p v-else class="text"><PageText :text="text" :place="place" /></p>
    <div v-if="sent && images" class="pictures">
      <SentImage
        v-for="nth in images"
        :key="nth"
        :session="sent.session"
        :picture="{ turn: sent.turn, index: nth - 1, count: images }"
      />
    </div>
    <div v-else-if="previews?.length" class="pictures" role="img" :aria-label="t.images.attached(previews.length)">
      <img v-for="(preview, nth) in previews" :key="nth" :src="preview" alt="" />
    </div>
    <span v-else-if="images" class="images text-muted"
      ><Image :size="14" aria-hidden="true" />{{ t.images.attached(images) }}</span
    >
    <span v-for="name in files" :key="name" class="images text-muted"
      ><FileText :size="14" aria-hidden="true" />{{ name }}</span
    >
    <SentMentions v-if="mentions?.length" :mentions="mentions" :recorded="recorded" />
    <div v-if="!author" class="under">
      <slot name="state" /><MessageTime v-if="at !== undefined" :at="at" /><CopyAnswer :text="text" bare />
    </div>
    <div v-if="author && closes" class="more"><CopyAnswer :text="text" /><slot /></div>
  </div>
</template>

<style scoped>
.message {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  margin-top: 22px;
}

.message.follows {
  margin-top: 10px;
}

.message .author {
  overflow: hidden;
  min-width: 0;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Wird es eng, kürzt sich der Name, nicht die Zeit. */
.head {
  display: flex;
  gap: 8px;
  align-items: baseline;
}

/* Fingerbreit neben der ersten Zeile; der Rand nimmt der Nachricht die zusätzliche Höhe wieder. */
.body .beside {
  float: right;
  margin: -10px -8px -9px 0;
}

.place {
  width: 44px;
  height: 44px;
}

.own .text {
  min-width: 0;
  font-size: var(--text-reader);
  line-height: 1.6;
  overflow-wrap: anywhere;
  box-sizing: border-box;
  justify-self: end;
  /* Links bleibt Luft: So ist auch ein langer Auftrag als eigener zu erkennen. */
  max-width: calc(100% - 40px);
  margin: 0;
  padding: 10px 16px;
  background: var(--hover);
  border: 1px solid transparent;
  border-radius: 16px 16px 6px;
  white-space: pre-wrap;
}

.own .text :deep(.page-text) {
  white-space: inherit;
}

/* Noch nicht beim Agenten: gestrichelt; das Wort dazu steht darunter. */
.waits .text {
  color: var(--muted);
  background: transparent;
  border: 1px dashed var(--field-line);
}

/* Eine Vorschau unterwegs ist so groß wie die spätere (`SentImage.vue`). */
.pictures {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.pictures > img {
  box-sizing: border-box;
  width: 88px;
  height: 88px;
  object-fit: cover;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
}

/* Das Zeichen steht an der rechten Kante der Blase; seine Fläche ragt an den Rand und in die Lücke zur Antwort. */
.under {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  justify-self: end;
  margin: -4px -14px -20px 0;
}

/* Fingerbreit, aber ohne die Lücke zur nächsten Nachricht zu vergrößern. */
.more {
  display: flex;
  gap: 4px;
  align-items: center;
  margin: -4px 0 -14px -8px;
}

/* Wird die Reihe eng, bleiben die Zeichen; die Wörter hören dann nur Vorleser. */
@container (max-width: 340px) {
  .more :deep(.word) {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
  }
}

@container (max-width: 440px) {
  .more:has(:deep([data-slot='page-mark'])) :deep(.word) {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
  }
}

.images {
  overflow-wrap: anywhere;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  justify-self: end;
  font-size: var(--text-s);
}
</style>
