// Public browser API key. Restrict its allowed domains in the Yandex developer console.
// Coordinates: Yandex Maps address card, Moscow, Dmitrovskoe shosse 157s16.
// https://yandex.ru/maps/?text=Москва%20Дмитровское%20шоссе%20157с16
export const MAP_CONFIG = Object.freeze({
  apiKey: '6f01fea6-9a66-4ce7-bd94-bd721a0cc0ff',
  apiUrl: 'https://api-maps.yandex.ru/v3/',
  lang: 'ru_RU',
  center: Object.freeze([37.538242, 55.899083]), // [longitude, latitude]
  routeDestination: Object.freeze([37.538355, 55.899080]), // [longitude, latitude]
  zoom: 16.5,
  margin: Object.freeze([100, 0, 0, 0]), // Space above the marker for its open card.
  zoomRange: Object.freeze({ min: 10, max: 20 }),
  theme: 'dark',
  behaviors: Object.freeze(['drag', 'pinchZoom', 'dblClick']),
  rootMargin: '400px 0px',
  timeoutMs: 20000,
  organization: 'AFN AUTO',
  address: 'Москва, Дмитровское шоссе, 157с16',
  hours: 'ежедневно, 10:00–21:00',
  logo: new URL('../images/favicon.png', import.meta.url).href
});

export function getRouteUrl() {
  const [longitude, latitude] = MAP_CONFIG.routeDestination;
  const url = new URL('https://yandex.ru/maps/');
  url.searchParams.set('rtext', `~${latitude},${longitude}`);
  url.searchParams.set('rtt', 'auto');
  return url.href;
}
