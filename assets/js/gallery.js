(() => {
  const viewer = document.querySelector('#gallery-viewer');
  const photos = Array.from(document.querySelectorAll('.service-gallery .gallery-photo'));
  // Links still open the originals if the browser has no native modal support.
  if (!photos.length || typeof viewer?.showModal !== 'function') return;

  const image = viewer.querySelector('.gallery-full-image');
  const counter = viewer.querySelector('.gallery-counter');
  const caption = viewer.querySelector('.gallery-caption');
  let current = 0;
  let opener;
  let gesture;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const thumbnail = photos[current].querySelector('img');
    image.src = photos[current].href;
    image.alt = thumbnail.alt;
    caption.textContent = thumbnail.alt;
    counter.textContent = `Фото ${current + 1} из ${photos.length}`;
  }

  photos.forEach((photo, index) => {
    photo.setAttribute('aria-haspopup', 'dialog');
    photo.setAttribute('aria-controls', viewer.id);
    photo.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = photo;
      showPhoto(index);
      viewer.showModal();
      document.body.classList.add('gallery-open');
    });
  });

  viewer.querySelector('.gallery-close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.gallery-prev').addEventListener('click', () => showPhoto(current - 1));
  viewer.querySelector('.gallery-next').addEventListener('click', () => showPhoto(current + 1));
  viewer.addEventListener('keydown', event => {
    if (!viewer.open) return;
    if (event.key === 'ArrowLeft') showPhoto(current - 1);
    else if (event.key === 'ArrowRight') showPhoto(current + 1);
    else if (event.key === 'Home') showPhoto(0);
    else if (event.key === 'End') showPhoto(photos.length - 1);
    else return;
    event.preventDefault();
  });
  // Native dialog handles Escape, focus trapping and inert background content.
  viewer.addEventListener('close', () => {
    document.body.classList.remove('gallery-open');
    gesture = undefined;
    opener?.focus({ preventScroll: true });
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.classList.contains('gallery-stage')) viewer.close();
  });
  image.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    image.setPointerCapture(event.pointerId);
  });
  image.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = undefined;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.4) showPhoto(current + (dx < 0 ? 1 : -1));
  });
  image.addEventListener('pointercancel', () => { gesture = undefined; });
  image.addEventListener('error', () => {
    caption.textContent = 'Не удалось загрузить фото. Попробуйте открыть его снова или перейдите к следующему.';
  });
})();
