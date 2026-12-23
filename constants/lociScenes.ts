import type { ImageSourcePropType } from 'react-native';

/**
 * Escenas fijas de los palacios de memoria, incluidas en la app: funcionan sin
 * conexión y no gastan cupo de IA. Cada imagen dibuja el texto que la acompaña;
 * si cambia uno, hay que cambiar la otra. Generadas con FLUX.1 schnell.
 */
const SCENES: Record<string, ImageSourcePropType> = {
  starter_solar_m0: require('../assets/loci/solar-0.jpg'),
  starter_solar_m1: require('../assets/loci/solar-1.jpg'),
  starter_solar_m2: require('../assets/loci/solar-2.jpg'),
  starter_solar_m3: require('../assets/loci/solar-3.jpg'),
  starter_solar_m4: require('../assets/loci/solar-4.jpg'),
  starter_solar_m5: require('../assets/loci/solar-5.jpg'),
  starter_solar_m6: require('../assets/loci/solar-6.jpg'),
  starter_solar_m7: require('../assets/loci/solar-7.jpg'),
  starter_compra_m0: require('../assets/loci/compra-0.jpg'),
  starter_compra_m1: require('../assets/loci/compra-1.jpg'),
  starter_compra_m2: require('../assets/loci/compra-2.jpg'),
  starter_compra_m3: require('../assets/loci/compra-3.jpg'),
  starter_compra_m4: require('../assets/loci/compra-4.jpg'),
  starter_arcoiris_m0: require('../assets/loci/arcoiris-0.jpg'),
  starter_arcoiris_m1: require('../assets/loci/arcoiris-1.jpg'),
  starter_arcoiris_m2: require('../assets/loci/arcoiris-2.jpg'),
  starter_arcoiris_m3: require('../assets/loci/arcoiris-3.jpg'),
  starter_arcoiris_m4: require('../assets/loci/arcoiris-4.jpg'),
  starter_arcoiris_m5: require('../assets/loci/arcoiris-5.jpg'),
  starter_arcoiris_m6: require('../assets/loci/arcoiris-6.jpg'),
  leccion_entrance: require('../assets/loci/leccion-entrance.jpg'),
  leccion_hall: require('../assets/loci/leccion-hall.jpg'),
  leccion_library: require('../assets/loci/leccion-library.jpg'),
  leccion_balcony: require('../assets/loci/leccion-balcony.jpg'),
  leccion_dome: require('../assets/loci/leccion-dome.jpg'),
  casa_entrance_llave: require('../assets/loci/casa-0.jpg'),
  casa_kitchen_manzana: require('../assets/loci/casa-1.jpg'),
  casa_living_libro: require('../assets/loci/casa-2.jpg'),
  casa_bedroom_reloj: require('../assets/loci/casa-3.jpg'),
  casa_office_guitarra: require('../assets/loci/casa-4.jpg'),
  casa_bath_sombrero: require('../assets/loci/casa-5.jpg'),
  casa_garden_paraguas: require('../assets/loci/casa-6.jpg'),
  casa_attic_vela: require('../assets/loci/casa-7.jpg'),
};

/** Imagen fija de una escena, por el id del recuerdo o por tema, lugar y objeto. */
export const lociScene = (key: string): ImageSourcePropType | undefined => SCENES[key];

/** La imagen propia del lector tiene prioridad sobre la escena fija. */
export const memoryImage = (memory?: { id: string; image_url?: string }): ImageSourcePropType | undefined =>
  memory && (memory.image_url ? { uri: memory.image_url } : lociScene(memory.id));
