const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.navigation');
function closeMenu() {
  nav?.classList.remove('open');
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.setAttribute('aria-label', 'Открыть меню');
}
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  nav.classList.toggle('open', open);
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
window.matchMedia('(min-width: 901px)').addEventListener('change', closeMenu);

const slides = Array.from(document.querySelectorAll('.slide'));
let activeSlide = 0;
let slideTimer;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function updateSlideshow() {
  clearInterval(slideTimer);
  if (slides.length < 2 || reducedMotion.matches || document.hidden) return;
  slideTimer = setInterval(() => {
    slides[activeSlide].classList.remove('active');
    activeSlide = (activeSlide + 1) % slides.length;
    slides[activeSlide].classList.add('active');
  }, 6000);
}
reducedMotion.addEventListener('change', updateSlideshow);
document.addEventListener('visibilitychange', updateSlideshow);
updateSlideshow();

