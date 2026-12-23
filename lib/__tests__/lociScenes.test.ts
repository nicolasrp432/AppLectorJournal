import { LOCI_OBJECTS } from '../../constants/passages';
import { lociScene, memoryImage } from '../../constants/lociScenes';
import { STARTER_PALACES } from '../../constants/lociStarterPalaces';

it('cada recuerdo de los palacios de ejemplo tiene su escena', () => {
  const missing = STARTER_PALACES.flatMap((p) => p.memories).filter((m) => !memoryImage(m)).map((m) => m.id);
  expect(missing).toEqual([]);
});

it('el recorrido clásico de la casa tiene las ocho escenas', () => {
  // Mismo orden que ROOM_THEMES.casa, que empareja cada lugar con LOCI_OBJECTS.
  const rooms = ['entrance', 'kitchen', 'living', 'bedroom', 'office', 'bath', 'garden', 'attic'];
  expect(rooms.filter((room, i) => !lociScene(`casa_${room}_${LOCI_OBJECTS[i]}`))).toEqual([]);
});

it('prefiere la imagen propia del lector', () => {
  expect(memoryImage({ id: 'starter_solar_m0', image_url: 'https://ejemplo.test/a.jpg' })).toEqual({ uri: 'https://ejemplo.test/a.jpg' });
  expect(memoryImage({ id: 'desconocido' })).toBeUndefined();
});
