const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.vdes-gallery').forEach((gallery) => {
  const track = gallery.querySelector('.vdes-gallery-track');
  let distance = 0;
  let phase = 0;
  let frame = 0;
  let previousTime;
  let visible = false;
  let hovered = false;
  let focused = false;
  let drag;
  let suppressClick = false;

  function getOffset() {
    // A cosine cycle slows to a stop before reversing at either edge.
    return distance * (1 - Math.cos(phase * Math.PI)) / 2;
  }

  function render() {
    track.style.transform = `translateX(${-getOffset()}px)`;
  }

  function animate(time) {
    const duration = Math.max(8000, distance * 23);
    const elapsed = previousTime === undefined ? 0 : Math.min(time - previousTime, 64);
    phase = (phase + elapsed / duration) % 2;
    previousTime = time;
    render();
    frame = requestAnimationFrame(animate);
  }

  function updatePlayback() {
    if (distance && visible && !hovered && !focused && !drag) {
      if (!frame) frame = requestAnimationFrame(animate);
      return;
    }

    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
  }

  function measure() {
    gallery.classList.toggle('is-sliding', !reducedMotion.matches);
    distance = reducedMotion.matches ? 0 : track.scrollWidth - track.clientWidth;
    render();
    updatePlayback();
  }

  function setOffset(offset) {
    const clampedOffset = Math.min(distance, Math.max(0, offset));
    const nextPhase = Math.acos(1 - 2 * clampedOffset / distance) / Math.PI;
    phase = phase > 1 ? 2 - nextPhase : nextPhase;
    render();
  }

  function reveal(link) {
    const card = link.getBoundingClientRect();
    const lane = track.getBoundingClientRect();
    const left = card.left - lane.left;
    const right = card.right - lane.left;
    setOffset(Math.min(left, Math.max(right - lane.width, getOffset())));
  }

  function endDrag(event) {
    if (drag?.pointerId !== event.pointerId) return;

    drag = undefined;
    gallery.classList.remove('is-dragging');
    updatePlayback();
  }

  gallery.addEventListener('pointerdown', (event) => {
    if (!distance || drag || !event.isPrimary || event.button !== 0) return;

    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, offset: getOffset() };
    suppressClick = false;
    updatePlayback();
  });

  window.addEventListener('pointermove', (event) => {
    if (!distance || drag?.pointerId !== event.pointerId) return;

    const horizontal = event.clientX - drag.x;
    if (!suppressClick) {
      const vertical = event.clientY - drag.y;
      if (Math.abs(horizontal) < 6 || Math.abs(horizontal) <= Math.abs(vertical)) return;

      suppressClick = true;
      gallery.classList.add('is-dragging');
      gallery.setPointerCapture(event.pointerId);
    }

    setOffset(drag.offset - horizontal);
  });

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  gallery.addEventListener('lostpointercapture', (event) => {
    if (event.target === gallery) endDrag(event);
  });
  gallery.addEventListener('dragstart', (event) => {
    if (distance) event.preventDefault();
  });
  gallery.addEventListener('click', (event) => {
    if (!suppressClick || !event.detail) return;

    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  gallery.addEventListener('pointerenter', (event) => {
    hovered = event.pointerType !== 'touch';
    updatePlayback();
  });
  gallery.addEventListener('pointerleave', () => {
    hovered = false;
    updatePlayback();
  });
  gallery.addEventListener('focusin', (event) => {
    focused = event.target.matches(':focus-visible');
    if (distance && focused) reveal(event.target);
    updatePlayback();
  });
  gallery.addEventListener('focusout', (event) => {
    focused = gallery.contains(event.relatedTarget);
    updatePlayback();
  });

  new ResizeObserver(measure).observe(track);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(gallery);
  reducedMotion.addEventListener('change', measure);
  measure();
});
