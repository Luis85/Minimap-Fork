<script setup lang="ts">
/** Öffentlicher Wortlaut mit sichtbarer Markierung vor der Bestätigung (release/08). */
import { computed, useTemplateRef } from 'vue'
import { FEEDBACK_REPOSITORY, type FeedbackPost as Post } from '../../../../shared/feedback'
import { useMessages } from '../../composables/use-i18n'
import {
  hasFeedbackMention,
  hasHiddenFeedbackCharacters,
  hasLiteralFeedbackBracket
} from '../../frame/feedback-visible'
import { useFeedbackStore } from '../../stores/feedback'
import FeedbackVisibleText from './FeedbackVisibleText.vue'

const props = defineProps<{ post: Post }>()
const feedback = useFeedbackStore()
const t = useMessages()
const notice = useTemplateRef<HTMLParagraphElement>('notice')
const mentions = computed(() => hasFeedbackMention(props.post.title) || hasFeedbackMention(props.post.body))
const markings = computed(() => {
  const { title, body } = props.post
  const words = t.value.feedback
  const notes = []
  if (hasHiddenFeedbackCharacters(title) || hasHiddenFeedbackCharacters(body)) notes.push(words.hiddenCharacters)
  if (hasLiteralFeedbackBracket(title) || hasLiteralFeedbackBracket(body)) notes.push(words.literalBrackets)
  if (notes.length === 0) return ''
  return [...notes, words.copyOriginal].join(' ')
})
const postedBy = computed(
  () => feedback.receipt?.postedBy ?? (feedback.state?.kind === 'published' ? feedback.state.postedBy : undefined)
)
const author = computed(() => postedBy.value ?? props.post.author)
const differentAuthor = computed(() => {
  const expected = props.post.author
  const actual = author.value
  if (actual.login === expected.login) {
    if (actual.id === expected.id) return
    return t.value.feedback.differentAccount(actual.login)
  }
  return t.value.feedback.differentAuthor(expected.login, actual.login)
})
function focus() {
  notice.value?.focus()
}
defineExpose({ focus })
</script>

<template>
  <section class="post" aria-labelledby="feedback-post-title">
    <div id="feedback-post-info" class="post-info">
      <p v-if="feedback.preview" ref="notice" class="public-note" tabindex="-1">{{ t.feedback.publicNote }}</p>
      <template v-else-if="feedback.issue">
        <p ref="notice" class="issue" tabindex="-1" :role="differentAuthor ? 'alert' : undefined">
          <span v-if="differentAuthor" class="public-note">{{ differentAuthor }}</span>
          <a :href="feedback.issue.url" @click.prevent="feedback.openIssue()">
            {{ t.feedback.issue }} #{{ feedback.issue.number }}
          </a>
        </p>
        <p v-if="feedback.receipt && !feedback.removed" role="alert">{{ t.feedback.receipt }}</p>
      </template>
      <template v-else>
        <p ref="notice" class="public-note" tabindex="-1">{{ t.feedback.unknown }}</p>
        <p v-if="!feedback.unread && !feedback.removed">{{ t.feedback.unknownHelp }}</p>
      </template>

      <dl>
        <dt>{{ t.feedback.repository }}</dt>
        <dd>{{ FEEDBACK_REPOSITORY }}</dd>
        <dt>{{ feedback.issue ? t.feedback.publishedBy : t.feedback.account }}</dt>
        <dd>@{{ author.login }}</dd>
      </dl>
      <p v-if="feedback.preview" class="hint">{{ t.feedback.eligible }}</p>
      <p v-if="feedback.preview && mentions">{{ t.feedback.mentions }}</p>
      <p v-if="markings" class="hint">{{ markings }}</p>
    </div>
    <h2 id="feedback-post-title">
      <FeedbackVisibleText :text="post.title" />
    </h2>
    <pre><FeedbackVisibleText :text="post.body" /></pre>
  </section>
</template>

<style scoped>
.post,
.post-info {
  display: grid;
  gap: 12px;
  min-width: 0;
  overflow-wrap: anywhere;
  user-select: text;
}

p,
dl,
dd,
pre {
  margin: 0;
}

.public-note,
a {
  font-weight: 600;
}

.issue {
  display: grid;
  gap: 4px;
}

a {
  justify-self: start;
  color: var(--accent);
}

dl {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 4px 12px;
}

dt {
  color: var(--muted);
}

h2 {
  border-top: 1px solid var(--line);
  padding-top: 12px;
  white-space: pre-wrap;
}

pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font: inherit;
  line-height: 1.5;
}
</style>
