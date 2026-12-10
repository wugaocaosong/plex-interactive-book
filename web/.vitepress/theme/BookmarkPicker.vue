<script setup lang="ts">
import { ref } from "vue";
import { BOOKMARK_TAGS, type BookmarkTag } from "./types";

/** 打书签时选分类、写一句备注的小卡片，轻量不挡正文。 */
const props = defineProps<{ title: string; tag: BookmarkTag; note: string }>();
const emit = defineEmits<{ save: [pick: { tag: BookmarkTag; note: string }]; cancel: [] }>();

const tag = ref<BookmarkTag>(props.tag);
const note = ref(props.note);
</script>

<template>
  <section class="bookmark-picker" role="region" aria-label="添加书签">
    <header class="bp-head">
      <span class="bp-kicker">添加书签</span>
      <h3>{{ title }}</h3>
      <button class="bp-close" aria-label="关闭" @click="emit('cancel')">×</button>
    </header>
    <div class="bp-tags" role="radiogroup" aria-label="书签分类">
      <button
        v-for="item in BOOKMARK_TAGS"
        :key="item.key"
        role="radio"
        :aria-checked="tag === item.key"
        class="bp-tag"
        :class="[`bp-${item.key}`, { on: tag === item.key }]"
        @click="tag = item.key"
      >
        <b>{{ item.icon }} {{ item.label }}</b>
        <small>{{ item.hint }}</small>
      </button>
    </div>
    <textarea
      v-model="note"
      class="bp-note"
      rows="2"
      placeholder="写一句备注，方便以后想起来为什么收它（可留空）"
      aria-label="书签备注"
      @keydown.escape.prevent="emit('cancel')"
    />
    <footer class="bp-actions">
      <button class="bp-save" @click="emit('save', { tag: tag, note: note })">收进书签</button>
      <button class="bp-cancel" @click="emit('cancel')">取消</button>
    </footer>
  </section>
</template>
