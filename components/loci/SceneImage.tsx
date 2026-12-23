import React, { useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

/**
 * Ilustración a lo ancho de una tarjeta. El marco fija la altura: en web, una
 * imagen con aspectRatio propio toma el alto del archivo.
 */
export function SceneImage({ source, label, ratio = 1.2, onFail }: {
  source?: ImageSourcePropType;
  label: string;
  ratio?: number;
  onFail?: () => void;
}) {
  const [failed, fail] = useState(false);
  if (!source || failed) return null;
  return (
    <View style={{ width: '100%', aspectRatio: ratio, overflow: 'hidden' }}>
      <Image
        source={source}
        accessibilityLabel={label}
        onError={() => { fail(true); onFail?.(); }}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
      />
    </View>
  );
}
