import React from 'react';
import { Text, View } from 'react-native';
import { speed, type Entry } from '../../../lib/routine';
import { useAppearance } from '../useAppearance';
import { font, sub, u } from '../ui';

function Bars({ title, values, top }: { title: string; values: number[]; top: number }) {
  const { accent, tint } = useAppearance();
  return (
    <View style={u.card}>
      <Text style={[u.body, { fontFamily: font.bodyBold }]}>{title}</Text>
      {values.map((v, i) => (
        <View
          key={i}
          accessible
          accessibilityLabel={`Prueba ${i + 1}: ${v}`}
          style={[u.row, { gap: 10 }]}
        >
          <Text style={[u.note, { width: 70 }]}>Prueba {i + 1}</Text>
          <View style={{ flex: 1, height: 26, borderRadius: 8, backgroundColor: tint }}>
            <View
              style={{
                width: `${Math.min(100, (v / top) * 100)}%`,
                height: 26,
                borderRadius: 8,
                backgroundColor: accent,
                opacity: i === values.length - 1 ? 1 : 0.5,
              }}
            />
          </View>
          <Text style={[u.body, { fontFamily: font.bodyBold, width: 44, textAlign: 'right' }]}>
            {v}
          </Text>
        </View>
      ))}
    </View>
  );
}

// Pace never appears without comprehension, and two points are not a trend.
export function Results({ tests }: { tests: Entry[] }) {
  const pace = tests.map(speed);
  return (
    <>
      <Bars title="Palabras por minuto" values={pace} top={Math.max(300, ...pace)} />
      <Bars title="Respuestas correctas de 5" values={tests.map((t) => t.hits)} top={5} />
      <Text style={[u.body, { color: sub }]}>
        {tests.length < 3
          ? 'Todavía no se puede ver una tendencia. Una prueba puede salir alta o baja por el texto o por el día.'
          : 'Compara las dos gráficas a la vez. Leer más rápido solo es mejorar si sigues entendiendo lo mismo.'}
      </Text>
    </>
  );
}
