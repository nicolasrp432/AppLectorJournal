import React from 'react';
import { Image, View } from 'react-native';

// Each picture shows something the reader already knows, so it never gives away
// the next scene. `read` is how many scenes must be behind them to see it.
const pictures = [
  {
    read: 0,
    art: require('../../../assets/routine/llave.jpg'),
    alt: 'Una llave antigua con una etiqueta, entre los cubiertos de un cajón',
  },
  {
    read: 2,
    art: require('../../../assets/routine/trampilla.jpg'),
    alt: 'Una silla bajo la trampilla iluminada de un rellano',
  },
  {
    read: 5,
    art: require('../../../assets/routine/desvan.jpg'),
    alt: 'Una casa pequeña en un desván, con la mesa puesta',
  },
  {
    read: 7,
    art: require('../../../assets/routine/hojas.jpg'),
    alt: 'Unas hojas atadas con hilo junto a una taza de café',
  },
  {
    read: 9,
    art: require('../../../assets/routine/impermeable.jpg'),
    alt: 'Un impermeable azul con un botón rojo',
  },
  {
    read: 12,
    art: require('../../../assets/routine/mirilla.jpg'),
    alt: 'Una mujer mayor con una bolsa alarga la mano hacia una trampilla',
  },
  {
    read: 14,
    art: require('../../../assets/routine/sobres.jpg'),
    alt: 'Una lata de galletas llena de sobres',
  },
  {
    read: 17,
    art: require('../../../assets/routine/buzones.jpg'),
    alt: 'Cuatro buzones de madera, uno de ellos abierto',
  },
  {
    read: 19,
    art: require('../../../assets/routine/autobus.jpg'),
    alt: 'Una mujer mira a una niña con impermeable en un autobús',
  },
  {
    read: 23,
    art: require('../../../assets/routine/jardin.jpg'),
    alt: 'Un libro abierto en el banco de un jardín',
  },
  {
    read: 25,
    art: require('../../../assets/routine/imprenta.jpg'),
    alt: 'Una imprenta antigua en un desván',
  },
  {
    read: 26,
    art: require('../../../assets/routine/laser.jpg'),
    alt: 'Un hombre de espaldas apunta al techo con un medidor láser',
  },
  {
    read: 29,
    art: require('../../../assets/routine/escalera.jpg'),
    alt: 'Dos mujeres sentadas juntas en una escalera',
  },
  {
    read: 33,
    art: require('../../../assets/routine/suelo.jpg'),
    alt: 'Hojas extendidas por el suelo de un desván',
  },
  {
    read: 34,
    art: require('../../../assets/routine/reloj.jpg'),
    alt: 'Un reloj de cocina parado a las cuatro y diez',
  },
  {
    read: 38,
    art: require('../../../assets/routine/peldano.jpg'),
    alt: 'Un farol encendido en un peldaño de la escalera',
  },
  {
    read: 41,
    art: require('../../../assets/routine/caja.jpg'),
    alt: 'Una caja de lata con papeles antiguos',
  },
  {
    read: 42,
    art: require('../../../assets/routine/notaria.jpg'),
    alt: 'El despacho de una notaría',
  },
  {
    read: 44,
    art: require('../../../assets/routine/cartas.jpg'),
    alt: 'Una planta y un paquete de cartas junto a la ventana',
  },
  {
    read: 46,
    art: require('../../../assets/routine/blanco.jpg'),
    alt: 'Una hoja en blanco y una pluma ante una ventana al amanecer',
  },
  {
    read: 48,
    art: require('../../../assets/routine/primavera.jpg'),
    alt: 'Una ventana abierta sobre los tejados, con una llave colgada',
  },
];

export function StoryArt({ read, ratio = 1.75 }: { read: number; ratio?: number }) {
  const { art, alt } = pictures.filter((p) => p.read <= read).pop()!;
  // The box sets the size: on the web an image would otherwise keep its own height.
  return (
    <View style={{ width: '100%', aspectRatio: ratio, backgroundColor: '#0F342C' }}>
      <Image
        source={art}
        accessible
        accessibilityRole="image"
        accessibilityLabel={alt}
        resizeMode="cover"
        style={{ position: 'absolute', width: '100%', height: '100%' }}
      />
    </View>
  );
}
