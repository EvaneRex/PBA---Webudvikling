<script setup>
function animateHeight(el, done, opening) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    return
  }

  const height = opening
    ? el.scrollHeight
    : el.getBoundingClientRect().height

  el.style.overflow = 'hidden'

  const frames = opening
    ? [
        { height: '0px', opacity: 0 },
        { height: `${height}px`, opacity: 1 },
      ]
    : [
        { height: `${height}px`, opacity: 1 },
        { height: '0px', opacity: 0 },
      ]

  const animation = el.animate(frames, {
    duration: 300,
    easing: 'ease-in-out',
  })

  let finished = false

  function finish() {
    if (finished) return
    finished = true

    el.style.overflow = ''
    done()
  }

  animation.onfinish = finish
  animation.oncancel = finish
}

function enter(el, done) {
  animateHeight(el, done, true)
}

function leave(el, done) {
  animateHeight(el, done, false)
}
</script>

<template>
  <Transition
    :css="false"
    @enter="enter"
    @leave="leave"
  >
    <slot />
  </Transition>
</template>