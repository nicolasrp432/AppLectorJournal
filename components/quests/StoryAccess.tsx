import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { useTrail } from '../../store/useTrail';
import type { Episode } from '../../lib/serials';
import { SerialSession } from './SerialSession';
import { Button, Link, u } from './ui';

type Props = React.ComponentProps<typeof SerialSession> & { owner: string };

export function StoryAccess({ owner, ...props }: Props) {
  if (props.episode.story) return <SerialSession {...props} />;
  return (
    <PrivateStory key={[owner, props.world, props.number].join('/')} owner={owner} {...props} />
  );
}

function PrivateStory({ owner, ...props }: Props) {
  const { world, number, episode } = props;
  const [chapter, setChapter] = useState<Episode>();
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    const valid = () => live && useTrail.getState().owner === owner;
    const failure = () => {
      if (valid())
        setError('No se pudo cargar la historia. Comprueba tu conexión e inténtalo de nuevo.');
      live = false;
    };
    const timer = setTimeout(failure, 10000);
    async function read() {
      try {
        const { data, error } = await supabase.rpc('lectorlab_episode', {
          p_expected_owner: owner,
          p_world: world,
          p_episode: number,
        });
        if (!valid()) return;
        if (error) return failure();
        if (!data) return setError('Este episodio requiere acceso Premium en tu cuenta.');
        const story = data as Episode;
        if (
          story.title !== episode.title ||
          !story.story ||
          !story.transfer ||
          !Array.isArray(story.tasks) ||
          story.tasks.length !== 4 ||
          story.tasks.some(
            (q, i) =>
              q.skill !== episode.tasks[i].skill || !q.ask || !q.why || q.options?.length !== 3,
          )
        )
          return failure();
        setChapter(story);
      } catch {
        failure();
      } finally {
        clearTimeout(timer);
      }
    }
    void read();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [owner, world, number, attempt, episode]);
  if (chapter) return <SerialSession {...props} episode={chapter} />;
  return (
    <View
      style={{
        flex: 1,
        padding: 28,
        gap: 16,
        alignSelf: 'center',
        maxWidth: 480,
        justifyContent: 'center',
      }}
    >
      <Text style={u.h2}>{episode.title}</Text>
      {error ? (
        <>
          <Text accessibilityRole="alert" style={u.body}>
            {error}
          </Text>
          <Button
            label="Volver a intentar"
            run={() => {
              setError('');
              retry((i) => i + 1);
            }}
          />
        </>
      ) : (
        <ActivityIndicator accessibilityLabel="Cargando historia" />
      )}
      <Link label="Volver" run={props.onClose} icon="arrow-back" />
    </View>
  );
}
