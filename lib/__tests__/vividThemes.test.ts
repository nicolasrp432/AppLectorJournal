import { REWARDS } from '../../constants/rewards';
import { equippedTone, vividChoices, vividThemes } from '../../constants/vividThemes';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const v = parseInt(hex.slice(start, start + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

it('ofrece Lima gratis y conserva los identificadores, precios y requisitos originales', () => {
  const themes = REWARDS.filter((r) => r.type === 'theme');
  expect(vividChoices[0]).toMatchObject({ title: 'Lima', value: '#D7FF3F', cost: 0 });
  expect(vividChoices.map((r) => r.id).sort()).toEqual(themes.map((r) => r.id).sort());
  expect(new Set([...themes, ...vividChoices].map((r) => r.value)).size).toBe(themes.length * 2);
  for (const original of themes) {
    const choice = vividChoices.find((r) => r.id === original.id)!;
    expect(choice).toEqual({
      ...original,
      title: choice.title,
      desc: choice.desc,
      value: choice.value,
    });
    expect(equippedTone(original.id, original.value)).toBeUndefined();
    expect(equippedTone(original.id, undefined)).toBeUndefined();
    expect(equippedTone(original.id, choice.value?.toLowerCase())).toBe(vividThemes[original.id]);
  }
  expect(equippedTone('theme-green', vividThemes['theme-blue'].value)).toBeUndefined();
});

it.each(Object.values(vividThemes))(
  '$title mantiene el contraste de textos sobre botones y fondos',
  (tone) => {
    expect(contrast(tone.value, tone.foreground)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tone.tint, tone.accent)).toBeGreaterThanOrEqual(4.5);
  },
);
