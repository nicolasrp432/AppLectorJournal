// Cada ensayo es efímero. Ningún resultado se guarda en las sesiones del curso.
export type Drill =
  | { kind: 'focus' }
  | { kind: 'grid'; reverse: boolean }
  | { kind: 'page'; body: string; clock?: boolean }
  | { kind: 'number'; question: string; answer: number; unit: string; why: string }
  | { kind: 'series'; cards: string[]; auto?: boolean }
  | {
      kind: 'build';
      task: string;
      tiles: string[];
      correct: number[];
      why: string;
      unordered?: boolean;
      places?: string[];
    }
  | { kind: 'recall'; question: string; ideas: string[] };

type Game = { title: string; drills: Drill[] };
export const games: Record<string, (second: boolean) => Game> = {
  reading_test: (second) => ({
    title: 'Un detalle del viaje',
    drills: [
      {
        kind: 'page',
        clock: true,
        body: second
          ? 'El tren llegó al andén cuatro. Vera subió al sexto vagón y buscó su asiento junto a la ventana. Desde allí alcanzó a ver a su abuelo.'
          : 'Leo llegó al embarcadero a las ocho. La niebla retrasó la salida hasta las nueve. A las diez ya caminaba por las calles de la isla.',
      },
      second
        ? {
            kind: 'number',
            question: '¿En qué vagón viajaba Vera?',
            answer: 6,
            unit: 'Vagón',
            why: 'El cuatro era el andén. Vera viajó en el sexto vagón.',
          }
        : {
            kind: 'number',
            question: '¿A qué hora salió el barco?',
            answer: 9,
            unit: 'Hora',
            why: 'Leo llegó a las ocho, salió a las nueve y estaba en la isla a las diez.',
          },
    ],
  }),
  focus_circle: () => ({ title: 'Un punto de referencia', drills: [{ kind: 'focus' }] }),
  schulte: (reverse) => ({
    title: reverse ? 'Vuelta atrás' : 'De uno en uno',
    drills: [{ kind: 'grid', reverse }],
  }),
  reading: (second) => {
    const cards = second
      ? ['Bajo la nieve', 'quedaron ocultas', 'las huellas', 'del zorro.']
      : ['Al caer la tarde', 'las golondrinas', 'se refugiaron', 'bajo el puente.'];
    return {
      title: 'Una frase en cuatro pulsos',
      drills: [
        { kind: 'series', cards, auto: true },
        {
          kind: 'build',
          task: second
            ? '¿Qué quedó oculto? Forma la respuesta.'
            : '¿Dónde se refugiaron? Forma la respuesta.',
          tiles: second
            ? ['Las huellas', 'del perro.', 'del zorro.', 'Las patas']
            : ['Sobre', 'el tejado.', 'Bajo', 'el puente.'],
          correct: second ? [0, 2] : [2, 3],
          why: cards.join(' '),
        },
      ],
    };
  },
  wordspan: (second) => {
    const cards = second ? ['Llave', 'Globo', 'Rama', 'Tren'] : ['Vela', 'Pera', 'Luna'];
    return {
      title: 'Una cadena de imágenes',
      drills: [
        { kind: 'series', cards },
        {
          kind: 'build',
          task: 'Recupera las palabras en orden. Hay una intrusa.',
          tiles: [...cards, second ? 'Piedra' : 'Reloj'],
          correct: cards.map((_, i) => i),
          why: cards.join(' → ') + '.',
        },
      ],
    };
  },
  loci: (second) => {
    const places = second ? ['Portal', 'Ascensor', 'Azotea'] : ['Recibidor', 'Cocina', 'Balcón'];
    const tiles = second ? ['Piano', 'Pulpo', 'Bicicleta'] : ['Naranja', 'Ancla', 'Sombrero'];
    return {
      title: 'Una casa insólita',
      drills: [
        {
          kind: 'series',
          cards: second
            ? [
                'Portal · Un piano bloquea la puerta.',
                'Ascensor · Un pulpo pulsa todos los botones.',
                'Azotea · Una bicicleta gira sobre la antena.',
              ]
            : [
                'Recibidor · Una naranja enorme tapa el espejo.',
                'Cocina · Un ancla cuelga sobre el fogón.',
                'Balcón · Un sombrero anida en la maceta.',
              ],
        },
        {
          kind: 'build',
          task: 'Los lugares han cambiado de orden. Elige el objeto de cada lugar, de arriba abajo.',
          places: [places[1], places[2], places[0]],
          tiles,
          correct: [1, 2, 0],
          why: places.map((place, i) => place + ' · ' + tiles[i]).join('   →   '),
        },
      ],
    };
  },
  comprehension: (second) => ({
    title: 'Dos pistas, una conclusión',
    drills: [
      second
        ? {
            kind: 'build',
            task: 'Marca las dos pistas que sugieren que alguien entró con un perro.',
            tiles: [
              'La puerta es de madera.',
              'Unas huellas de patas mojadas cruzan el pasillo.',
              'Hay una correa húmeda en el perchero.',
              'La ventana da al jardín.',
            ],
            correct: [1, 2],
            unordered: true,
            why: 'Las huellas indican el paso de un animal y la correa apunta a un perro. Es una interpretación posible, no una certeza.',
          }
        : {
            kind: 'build',
            task: 'Marca las dos pistas que explican por qué el patio estaba seco después de la lluvia.',
            tiles: [
              'El techo retráctil se cerró antes de llover.',
              'El patio tiene seis bancos.',
              'El suelo es de piedra.',
              'El techo cubre todo el patio.',
            ],
            correct: [0, 3],
            unordered: true,
            why: 'Importan tanto el momento del cierre como la superficie cubierta. El material del suelo por sí solo no explica que siguiera seco.',
          },
    ],
  }),
  freereading: (second) => ({
    title: 'Cuéntalo sin mirar',
    drills: [
      {
        kind: 'page',
        body: second
          ? 'El ayuntamiento dejó de segar una franja del parque. Al mes, aparecieron flores silvestres. Una clase del barrio visitó el lugar para dibujar los insectos que llegaban a ellas.'
          : 'La biblioteca abría cuando las clases ya habían empezado. Muchos estudiantes querían devolver sus libros antes de entrar al colegio. Una vecina propuso un buzón exterior. Desde entonces pueden dejarlos al pasar.',
      },
      second
        ? {
            kind: 'recall',
            question: '¿Qué cambió en el parque y qué pasó después?',
            ideas: [
              'Dejaron de cortar la hierba en una zona.',
              'Crecieron flores y la clase dibujó los insectos que las visitaban.',
            ],
          }
        : {
            kind: 'recall',
            question: '¿Qué problema tenían los estudiantes y cómo se resolvió?',
            ideas: [
              'Antes de clase la biblioteca aún estaba cerrada.',
              'Con el buzón podían devolver los libros a cualquier hora.',
            ],
          },
    ],
  }),
  boss: (second) => {
    const cards = second ? ['Papel', 'Tinta', 'Sello'] : ['Tarro', 'Miel', 'Tapa'];
    return {
      title: 'El encargo',
      drills: [
        {
          kind: 'page',
          clock: true,
          body: second
            ? 'El taller solo acepta cartas selladas antes del cierre. Isa terminó de escribir cuando ya habían cerrado. Sin sellar la carta, la dejó sobre la mesa.'
            : 'En el mercado solo se venden frascos cerrados. Nico llenó uno con miel, pero su última tapa no encajaba. Decidió llevar el frasco de vuelta a casa.',
        },
        { kind: 'series', cards },
        {
          kind: 'build',
          task: 'Reconstruye la serie en orden.',
          tiles: cards,
          correct: [0, 1, 2],
          why: 'Orden de la serie · ' + cards.join(' → ') + '.',
        },
        second
          ? {
              kind: 'build',
              task: '¿Por qué no podían aceptar la carta? Marca dos motivos.',
              tiles: [
                'Faltaba la firma.',
                'Faltaba el sello.',
                'El taller ya había cerrado.',
                'Se agotó la tinta.',
              ],
              correct: [1, 2],
              unordered: true,
              why: 'Isa incumplió las dos condiciones. Le faltaba el sello y ya era tarde.',
            }
          : {
              kind: 'build',
              task: '¿Por qué Nico no podía vender el frasco? Marca las dos pistas que lo explican.',
              tiles: [
                'Había poca miel.',
                'El mercado solo admite frascos cerrados.',
                'La tapa no encajaba.',
                'La miel era cara.',
              ],
              correct: [1, 2],
              unordered: true,
              why: 'Combina la norma del mercado con el problema de la tapa. La cantidad y el precio no aparecen como motivos.',
            },
      ],
    };
  },
};

export function shuffled(size: number, random = Math.random) {
  const values = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export type Build = Extract<Drill, { kind: 'build' }>;
export function toggleTile(drill: Build, selected: number[], index: number) {
  if (selected.includes(index)) return selected.filter((n) => n !== index);
  if (!drill.tiles[index] || selected.length >= drill.correct.length) return selected;
  return [...selected, index];
}

export function matches(drill: Build, selected: number[]) {
  return (
    selected.length === drill.correct.length &&
    drill.correct.every((n, i) => (drill.unordered ? selected.includes(n) : selected[i] === n))
  );
}

export function gridMove(current: number, cell: number, reverse: boolean) {
  const expected = reverse ? 9 - current : 1 + current;
  return current < 9 && expected === cell ? current + 1 : current;
}

// La cadena crece solo cuando se reconstruye sin pistas. El mazo se mantiene
// durante todo el intento, incluida la corrección.
export function chain(size: number, random = Math.random): Game {
  const words = [
    'Vela',
    'Pera',
    'Luna',
    'Llave',
    'Globo',
    'Rama',
    'Tren',
    'Reloj',
    'Barco',
    'Nube',
    'Puente',
    'Faro',
    'Espejo',
    'Cereza',
    'Ancla',
    'Piano',
  ];
  const count = Math.max(3, Math.min(7, Math.floor(size)));
  const tiles = shuffled(words.length, random)
    .slice(0, count + 1)
    .map((i) => words[i]);
  const cards = tiles.slice(0, count);
  return {
    title: 'Una cadena de ' + count + ' imágenes',
    drills: [
      { kind: 'series', cards },
      {
        kind: 'build',
        task: 'Recupera las palabras en orden. Hay una intrusa.',
        tiles,
        correct: cards.map((_, i) => i),
        why: cards.join(' → ') + '.',
      },
    ],
  };
}

export function buildClue(drill: Build, selected: number[]) {
  if (drill.unordered) {
    const hits = selected.filter((n) => drill.correct.includes(n)).length;
    return (
      hits +
      ' de ' +
      drill.correct.length +
      ' pistas encajan. Revisa qué dato explica la conclusión.'
    );
  }
  const pos = drill.correct.findIndex((n, i) => selected[i] !== n);
  if (pos === -1) return '';
  return drill.places
    ? 'Vuelve a imaginar la escena en «' + drill.places[pos] + '».'
    : pos === 0
      ? 'Revisa cómo empezaba la secuencia.'
      : 'Vas bien hasta «' + drill.tiles[selected[pos - 1]] + '». ¿Qué venía después?';
}

// Cada nivel cambia la tarea que se practica. El contenido base también se usa en la ruta clásica.
export function practiceGame(id: string, level: number, second: boolean): Game {
  if (id === 'wordspan') return chain(3 + 2 * level);
  const game = games[id](second);
  if (level === 0) return game;
  for (const d of game.drills) {
    if (d.kind === 'page') {
      if (id === 'reading_test') {
        d.body += second
          ? ' Una niña del vagón dos saludó desde la puerta.'
          : ' Otro barco salió a las once.';
        if (level === 2)
          d.body += second
            ? ' El billete de Vera indicaba el asiento ocho, justo delante del nueve.'
            : ' La vuelta estaba prevista a las doce, pero Leo prefirió esperar al barco de las tres.';
      }
      if (id === 'freereading') {
        d.body += second
          ? ' El viernes volvieron con lupas.'
          : ' La primera semana recogieron veinte libros.';
        if (level === 2)
          d.body += second
            ? ' Una alumna contó cuatro especies de abejas.'
            : ' Los sábados, Omar se encargaba de vaciarlo.';
      }
    }
    if (d.kind === 'recall' && id === 'freereading') {
      d.ideas.push(
        second ? 'El viernes regresaron con lupas.' : 'Recogieron veinte libros en una semana.',
      );
      if (level === 2)
        d.ideas.push(
          second
            ? 'Una alumna contó cuatro especies de abejas.'
            : 'Omar vaciaba el buzón los sábados.',
        );
    }
    if (id === 'boss' && (d.kind === 'series' || (d.kind === 'build' && !d.unordered))) {
      const extra = (second ? ['Sobre', 'Buzón'] : ['Etiqueta', 'Cesta']).slice(0, level);
      if (d.kind === 'series') d.cards = [...d.cards, ...extra];
      else {
        d.tiles = [...d.tiles.slice(0, 3), ...extra, ...d.tiles.slice(3)];
        d.correct = d.tiles.slice(0, 3 + level).map((_, i) => i);
        d.why = d.tiles.slice(0, 3 + level).join(' → ') + '.';
      }
    }
    if (d.kind === 'build' && id === 'comprehension') {
      d.tiles.push(
        ...(second
          ? [
              'Hay un paraguas mojado junto a la entrada.',
              'Una foto de un perro cuelga en la pared.',
            ]
          : ['Un árbol da sombra a una esquina.', 'Hay un desagüe junto a la puerta.']
        ).slice(0, level),
      );
    }
    if (d.kind === 'build' && id === 'loci') d.tiles.push(...['Campana', 'Jirafa'].slice(0, level));
  }
  return game;
}
