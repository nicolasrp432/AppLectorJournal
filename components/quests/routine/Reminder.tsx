import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { pushSupport, reminderHour, removeReminder, setReminder } from '../../../lib/push';
import { useDevice } from '../../../lib/offline';
import { Icon } from '../../ui/Icon';
import { Button, font, Link, u } from '../ui';

export const clock = (hour: number) => `${hour}:00`;

// undefined while it is being looked up, null when there is none.
export function useReminder(owner: string) {
  const [hour, set] = useState<number | null>();
  useEffect(() => {
    let live = true;
    set(undefined);
    if (owner === 'guest') return;
    reminderHour()
      .then((h) => live && set(h))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [owner]);
  return [hour, set] as const;
}

function Step({ label, icon, run }: { label: string; icon: 'add' | 'remove'; run: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={run}
      style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: '#E4E3D8',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={20} color="#122F29" />
    </Pressable>
  );
}

export function Reminder({
  start,
  hour,
  change,
  skip,
}: {
  start: number;
  hour: number | null;
  change: (hour: number | null) => void;
  skip?: () => void;
}) {
  const [at, pick] = useState(hour ?? start);
  const [busy, wait] = useState(false);
  const [problem, tell] = useState('');
  const shell = useDevice((s) => s.shell);
  const support = pushSupport();
  const act = async (work: () => Promise<number | null>) => {
    wait(true);
    tell('');
    try {
      change(await work());
    } catch (e) {
      tell(
        e === 'refused'
          ? 'Tu navegador no ha dado permiso. Puedes cambiarlo en los ajustes del sitio.'
          : 'No se ha podido guardar. Revisa la conexión y vuelve a intentarlo.',
      );
    } finally {
      wait(false);
    }
  };
  const save = () =>
    act(async () => {
      if ((await setReminder(at)) === 'refused') throw 'refused';
      return at;
    });
  return (
    <View style={[u.card, { gap: 12 }]}>
      <Text accessibilityRole="header" style={u.h2}>
        {hour === null ? '¿Te aviso cada día?' : `Aviso diario a las ${clock(hour)}`}
      </Text>
      {support === 'install' ? (
        <>
          <Text style={u.body}>
            En iPhone y iPad los avisos solo llegan si añades LectorApp a la pantalla de inicio.
            Ábrela desde ahí y podrás activarlos.
          </Text>
          <Button label="Cómo instalarla" run={() => router.push('/instalar')} />
        </>
      ) : support === 'blocked' ? (
        <Text style={u.body}>
          Tu navegador tiene bloqueados los avisos de LectorApp. Puedes permitirlos en los ajustes
          del sitio y volver aquí.
        </Text>
      ) : support === 'none' || shell === 'unavailable' ? (
        <Text style={u.body}>Este navegador no puede recibir avisos.</Text>
      ) : (
        <>
          <Text style={u.body}>
            Uno al día como mucho, y ninguno si ya has entrenado. Si dejas de venir, dejaré de
            insistir.
          </Text>
          <View style={[u.between, { paddingVertical: 4 }]}>
            <Step label="Una hora antes" icon="remove" run={() => pick((at + 23) % 24)} />
            <Text
              accessibilityLiveRegion="polite"
              style={[u.h2, { fontFamily: font.bodyBold, fontSize: 28, lineHeight: 34 }]}
            >
              {clock(at)}
            </Text>
            <Step label="Una hora después" icon="add" run={() => pick((at + 1) % 24)} />
          </View>
          <Button
            label={hour === null ? `Avisarme a las ${clock(at)}` : 'Guardar la hora'}
            disabled={busy || shell !== 'ready' || at === hour}
            run={save}
          />
          {hour !== null && (
            <Link
              icon="trash-outline"
              label="Quitar el aviso"
              run={() => act(() => removeReminder().then(() => null))}
            />
          )}
        </>
      )}
      {!!problem && (
        <Text accessibilityRole="alert" style={u.body}>
          {problem}
        </Text>
      )}
      {skip && <Link label="Ahora no" run={skip} />}
    </View>
  );
}
