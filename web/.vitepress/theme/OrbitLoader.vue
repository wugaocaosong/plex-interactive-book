<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), { label: '点亮星空' })
</script>

<template>
  <div class="orbit-loader" role="status" aria-live="polite">
    <svg aria-hidden="true" viewBox="0 0 208 164" fill="none">
      <g class="ol-stars" fill="#8cdfff">
        <path d="M34 51l2.6 8L44 62l-7.4 2.6L34 73l-2.6-8.4L24 62l7.4-3zM163 25l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
        <circle cx="56" cy="34" r="2"/><circle cx="151" cy="124" r="2.5"/>
        <circle cx="181" cy="74" r="1.8"/><circle cx="41" cy="134" r="1.8"/>
      </g>
      <g transform="rotate(-13 104 95)">
        <ellipse cx="104" cy="95" rx="92" ry="28" stroke="#779dff" stroke-opacity=".46" />
        <ellipse class="ol-trail" cx="104" cy="95" rx="92" ry="28" pathLength="100" stroke="#75faff" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="14 86" />
      </g>
      <ellipse class="ol-shadow" cx="104" cy="149" rx="26" ry="3" fill="#438afe" fill-opacity=".55"/>
      <g class="ol-bot">
        <path d="M82 95Q81 119 62 125Q106 117 132 131L121 93Z" fill="#008ea6"/>
        <g stroke="#b9d6fb" stroke-width="2" fill="#f6fbff">
          <rect x="87" y="111" width="12" height="22" rx="6" transform="rotate(20 93 122)"/>
          <rect x="109" y="111" width="12" height="22" rx="6" transform="rotate(-16 115 122)"/>
          <path d="M88 90Q78 104 85 117Q101 126 123 116Q129 111 120 90Z"/>
          <rect x="69" y="92" width="14" height="24" rx="7" transform="rotate(43 76 104)"/>
          <g class="ol-wave"><rect x="123" y="88" width="31" height="14" rx="7"/></g>
          <path d="M95 38Q103 21 122 19Q124 23 113 34L117 35L104 43Z" fill="#17dacd" stroke="#70fff9"/>
          <rect x="55" y="56" width="98" height="27" rx="13" fill="#56cfcf"/>
          <rect x="61" y="34" width="86" height="63" rx="30"/>
        </g>
        <rect x="70" y="44" width="68" height="45" rx="20" fill="#091833" stroke="#abbfdc" stroke-width="2"/>
        <path d="M78 58Q84 48 95 49" stroke="#47718f" stroke-width="3" stroke-linecap="round"/>
        <g class="ol-eyes" stroke="#63ffec" stroke-linecap="round" stroke-linejoin="round" stroke-width="4.6">
          <path d="M86 69l6-6 6 6m12 0 6-6 6 6"/>
        </g>
        <path d="M104 98l2.6 7 6.4 2.5-6.4 2.5-2.6 7-2.6-7-6.4-2.5 6.4-2.5z" fill="#00bfb8"/>
      </g>
    </svg>
    <span>小 E 正在{{ label }}<i aria-hidden="true">…</i></span>
  </div>
</template>

<style scoped>
.orbit-loader {
  display:grid;place-items:center;gap:6px;pointer-events:none;isolation:isolate;
  color:#e5f5ff;font:600 15px/1.6 "Noto Sans SC",sans-serif;letter-spacing:.08em;
  text-shadow:0 1px 6px #03112d;
}
.orbit-loader svg { width:clamp(132px,24vmin,210px);filter:drop-shadow(0 4px 16px #2f85ff55);overflow:visible }
.orbit-loader i { position:absolute;font-style:normal; }
.ol-bot, .ol-wave, .ol-eyes, .ol-shadow {transform-box:fill-box;transform-origin:center}
.ol-wave {transform-origin:left center;transform:rotate(-30deg)}
@media (prefers-reduced-motion:no-preference) {
  .ol-bot { animation:ol-hop 1.65s ease-in-out infinite }
  .ol-shadow { animation:ol-shrink 1.65s ease-in-out infinite }
  .ol-wave { animation:ol-wave .54s ease-in-out infinite alternate }
  .ol-eyes { animation:ol-blink 2.9s ease-in-out infinite }
  .ol-trail { animation:ol-orbit 2.3s linear infinite }
  .ol-stars { animation:ol-shine 1.3s ease-in-out infinite alternate }
}
@keyframes ol-hop { 50% {transform:translateY(-10px) rotate(-6deg)} }
@keyframes ol-wave { from{transform:rotate(-12deg)}to{transform:rotate(-52deg)} }
@keyframes ol-blink { 0%,60%,68%,100% {transform:scaleY(1)}64% {transform:scaleY(.08)} }
@keyframes ol-shrink { 50% {opacity:.48;transform:scaleX(.65)} }
@keyframes ol-orbit { to {stroke-dashoffset:-100} }
@keyframes ol-shine { from {opacity:.26} }
</style>