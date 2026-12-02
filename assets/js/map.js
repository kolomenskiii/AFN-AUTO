import { MAP_CONFIG, getRouteUrl } from './config.js';

// One shared promise per document, including repeated module execution.
const stateKey = Symbol.for('afn-auto.yandex-map');
const state = window[stateKey] ??= { apiPromise: null, maps: new WeakMap() };

function withTimeout(promise) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Map loading timed out')), MAP_CONFIG.timeoutMs);
    Promise.resolve(promise).then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
  });
}

function loadApi() {
  if (state.apiPromise) return state.apiPromise;
  state.apiPromise = withTimeout((async () => {
    if (!window.ymaps3) {
      await new Promise((resolve, reject) => {
        let script = document.querySelector('script[data-yandex-maps-v3], script[src^="https://api-maps.yandex.ru/v3/"]');
        const isNew = !script;
        if (isNew) {
          script = document.createElement('script');
          const url = new URL(MAP_CONFIG.apiUrl);
          url.searchParams.set('apikey', MAP_CONFIG.apiKey);
          url.searchParams.set('lang', MAP_CONFIG.lang);
          script.src = url.href;
          script.async = true;
          script.dataset.yandexMapsV3 = 'true';
        }
        const cleanup = () => {
          script.removeEventListener('load', onLoad);
          script.removeEventListener('error', onError);
        };
        const onLoad = () => { cleanup(); resolve(); };
        const onError = () => { cleanup(); reject(new Error('Map API unavailable')); };
        script.addEventListener('load', onLoad, { once: true });
        script.addEventListener('error', onError, { once: true });
        if (isNew) document.head.append(script);
      });
    }
    if (!window.ymaps3) throw new Error('Map API was not initialized');
    await window.ymaps3.ready;
    return window.ymaps3;
  })());
  return state.apiPromise;
}

function createMarker() {
  const root = document.createElement('div');
  root.className = 'map-marker';
  const pin = document.createElement('button');
  pin.className = 'map-pin';
  pin.type = 'button';
  pin.setAttribute('aria-label', `${MAP_CONFIG.organization}: адрес и время работы`);
  pin.setAttribute('aria-expanded', 'true');
  pin.setAttribute('aria-controls', 'map-popup');
  const logo = document.createElement('img');
  logo.src = MAP_CONFIG.logo;
  logo.alt = '';
  logo.width = 60;
  logo.height = 60;
  pin.append(logo);
  const popup = document.createElement('div');
  popup.id = 'map-popup';
  popup.className = 'map-popup';
  const title = document.createElement('strong');
  title.textContent = MAP_CONFIG.organization;
  const address = document.createElement('p');
  address.textContent = MAP_CONFIG.address;
  const hours = document.createElement('p');
  hours.textContent = `Время работы: ${MAP_CONFIG.hours}`;
  const route = document.createElement('a');
  route.href = getRouteUrl();
  route.target = '_blank';
  route.rel = 'noopener noreferrer';
  route.textContent = 'Построить маршрут';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'map-popup-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Закрыть карточку');
  function setOpen(open) {
    popup.hidden = !open;
    pin.setAttribute('aria-expanded', String(open));
  }
  pin.addEventListener('click', () => setOpen(popup.hidden));
  close.addEventListener('click', () => { setOpen(false); pin.focus(); });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') { setOpen(false); pin.focus(); }
  });
  // Keep marker/card interactions from dragging or double-click-zooming the map.
  ['pointerdown', 'dblclick'].forEach(type => root.addEventListener(type, event => event.stopPropagation()));
  popup.append(title, address, hours, route, close);
  const entrance = document.createElement('span');
  entrance.className = 'map-entrance';
  entrance.textContent = '← Заезд';
  root.append(pin, popup, entrance);
  return root;
}

export function initMap(shell) {
  if (state.maps.has(shell)) return state.maps.get(shell);
  const operation = (async () => {
    const canvas = shell.querySelector('.map-canvas');
    const fallback = shell.querySelector('.map-fallback');
    const status = shell.querySelector('.map-status');
    let map;
    shell.setAttribute('aria-busy', 'true');
    status.textContent = 'Загружаем карту…';
    try {
      const { YMap, YMapDefaultSchemeLayer, YMapDefaultFeaturesLayer, YMapMarker, YMapControls, YMapControlButton } = await loadApi();
      map = new YMap(canvas, {
        location: { center: [...MAP_CONFIG.center], zoom: MAP_CONFIG.zoom },
        theme: MAP_CONFIG.theme,
        margin: [...MAP_CONFIG.margin],
        behaviors: [...MAP_CONFIG.behaviors], // scrollZoom intentionally absent
        zoomRange: { ...MAP_CONFIG.zoomRange },
        copyrightsPosition: 'bottom right',
        showScaleInCopyrights: true
      });
      map.addChild(new YMapDefaultSchemeLayer({}));
      // A failure in a marker or control should not hide the underlying map.
      try {
        map.addChild(new YMapDefaultFeaturesLayer({}));
        map.addChild(new YMapMarker({ coordinates: [...MAP_CONFIG.center], zIndex: 100, blockBehaviors: true }, createMarker()));
        const controls = new YMapControls({ position: 'right', orientation: 'vertical' });
        for (const [label, delta, accessibleLabel] of [['+', 1, 'Увеличить масштаб'], ['−', -1, 'Уменьшить масштаб']]) {
          const element = document.createElement('button');
          element.type = 'button';
          element.className = 'map-zoom';
          element.textContent = label;
          element.setAttribute('aria-label', accessibleLabel);
          controls.addChild(new YMapControlButton({ element, background: '#111923', color: '#ffffff', onClick: () => {
            const zoom = Math.max(MAP_CONFIG.zoomRange.min, Math.min(MAP_CONFIG.zoomRange.max, map.zoom + delta));
            map.setLocation({ zoom, duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200 });
          } }));
        }
        map.addChild(controls);
      } catch (error) {
        console.warn('Yandex Maps controls failed:', error);
      }
      fallback.hidden = true;
      shell.dataset.mapState = 'ready';
      return map;
    } catch (error) {
      console.error('Yandex Maps failed:', error);
      map?.destroy();
      canvas.replaceChildren();
      shell.dataset.mapState = 'error';
      status.textContent = 'Карта недоступна. Адрес и маршрут ниже.';
      fallback.hidden = false;
      return null;
    } finally {
      shell.setAttribute('aria-busy', 'false');
    }
  })();
  state.maps.set(shell, operation);
  return operation;
}

document.querySelectorAll('[data-map-route]').forEach(link => { link.href = getRouteUrl(); });
const shell = document.getElementById('service-map');
if (shell && !shell.dataset.mapObserved) {
  shell.dataset.mapObserved = 'true';
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      void initMap(shell);
    }, { rootMargin: MAP_CONFIG.rootMargin });
    observer.observe(shell);
  } else {
    void initMap(shell);
  }
}
