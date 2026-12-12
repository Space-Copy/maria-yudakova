const contactLink = document.querySelector('.nav a[href="#contact"]');
const contactFooter = document.querySelector('#contact');

if (contactLink && contactFooter) {
  let highlightTimeout;

  contactLink.addEventListener('click', () => {
    contactFooter.classList.add('is-highlighted');
    const pulse = contactFooter.getAnimations?.().find(animation => animation.animationName === 'contact-pulse');
    if (pulse) pulse.currentTime = 0;

    clearTimeout(highlightTimeout);
    highlightTimeout = setTimeout(() => {
      contactFooter.classList.remove('is-highlighted');
    }, pulse?.effect?.getComputedTiming().endTime ?? 2000);
  });
}
