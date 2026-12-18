import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { QUESTS } from '../../constants/quests';
import { useReader, useReaderSettings } from '../../store/useReaderSettings';
import { useTrainingStatus, refreshTraining } from '../../store/useTrainingSync';
import { useTrail } from '../../store/useTrail';
import type { SyncStatus } from '../../lib/missionCloud';
import { Button, Link, u, font, ink } from './ui';

export function SyncPanel() {
  const owner = useTrail((s) => s.owner);
  return owner && owner !== 'guest' && owner !== 'local' ? (
    <Panel key={owner} owner={owner} />
  ) : null;
}

function statusText(status: SyncStatus, at?: number) {
  switch (status) {
    case 'busy':
      return 'Sincronizando…';
    case 'ok':
      return at
        ? 'Al día · ' +
            new Date(at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
        : 'Al día';
    case 'paused':
      return 'Termina o descarta la misión en curso para combinar el progreso.';
    case 'pending':
      return 'Pendiente. Se reintentará al recuperar la conexión.';
    case 'unavailable':
      return 'Servicio no disponible. El avance sigue aquí.';
    case 'storage':
      return 'No se pudo guardar en el dispositivo.';
    default:
      return 'Solo en este dispositivo';
  }
}
function Panel({ owner }: { owner: string }) {
  const { ready, error, syncEnabled, syncStatus, syncedAt, sync, setSync, trail } = useTrail();
  const training = !!useReader().trainingSync;
  const failed = useReaderSettings((s) => s.failed);
  const save = useReaderSettings((s) => s.save);
  const cloud = useTrainingStatus();
  const [expanded, show] = useState(false);
  const [copies, view] = useState(false);
  if (!ready) return null;
  const canTrain = !failed && training;
  const trainingStatus = failed
    ? 'storage'
    : !training
      ? 'off'
      : cloud.owner !== owner
        ? 'busy'
        : cloud.status;
  const valleyStatus = error ? 'storage' : syncStatus;
  const complete = trainingStatus === 'ok' && valleyStatus === 'ok';
  const busy = trainingStatus === 'busy' || valleyStatus === 'busy';
  const both = training && syncEnabled;
  const run = () => {
    if (useTrail.getState().owner !== owner) return;
    if (!failed) {
      if (canTrain) refreshTraining();
      else save(owner, { trainingSync: true });
    }
    if (!error) void (syncEnabled ? sync() : setSync(true));
  };
  return (
    <View style={u.card}>
      <View style={u.row}>
        <Ionicons name={complete ? 'cloud-done-outline' : 'cloud-outline'} size={25} color={ink} />
        <Text style={[u.h2, { flex: 1, fontSize: 21 }]}>Progreso en la nube</Text>
      </View>
      <Text style={u.note}>
        Entra con esta cuenta y activa la sincronización en cada dispositivo. Se combinan pasos,
        ejercicios, misiones y repasos. Tus XP de aventura e insignias se calculan a partir de esos
        resultados.
      </Text>
      <View accessibilityLiveRegion="polite" style={{ gap: 8 }}>
        <Text style={u.note}>
          <Text style={{ fontFamily: font.bodyBold, color: ink }}>Mundos y ejercicios · </Text>
          {statusText(trainingStatus, cloud.syncedAt)}
        </Text>
        <Text style={u.note}>
          <Text style={{ fontFamily: font.bodyBold, color: ink }}>Misiones del valle · </Text>
          {statusText(valleyStatus, syncedAt)}
        </Text>
      </View>
      {!both && (
        <Text style={u.note}>
          Supabase guarda fechas, niveles, tiempos, aciertos e ideas marcadas. El audio, las
          respuestas escritas y los borradores se quedan aquí. La partida de invitado se mantiene
          separada.
        </Text>
      )}
      {!failed && !error && (
        <Button
          icon={complete ? 'checkmark-circle-outline' : 'sync-outline'}
          disabled={busy}
          label={busy ? 'Sincronizando…' : both ? 'Sincronizar ahora' : 'Activar los seis mundos'}
          run={run}
        />
      )}
      <Link
        icon={expanded ? 'chevron-up' : 'options-outline'}
        label={expanded ? 'Cerrar opciones' : 'Elegir qué sincronizar'}
        run={() => show(!expanded)}
      />
      {expanded && (
        <>
          <Text style={u.note}>
            Pausar detiene el intercambio en este dispositivo y conserva los datos ya guardados. Las
            preferencias de lectura y el mundo que estás viendo se eligen en cada dispositivo.
          </Text>
          {(!failed || training) && (
            <Link
              label={training ? 'Pausar mundos y ejercicios' : 'Activar mundos y ejercicios'}
              icon={training ? 'pause-circle-outline' : 'cloud-outline'}
              run={() => save(owner, { trainingSync: !training })}
            />
          )}
          {canTrain && trainingStatus !== 'busy' && (
            <Link label="Actualizar ejercicios" icon="sync-outline" run={refreshTraining} />
          )}
          {(!error || syncEnabled) && (
            <Link
              label={syncEnabled ? 'Pausar el valle' : 'Activar el valle'}
              icon={syncEnabled ? 'pause-circle-outline' : 'cloud-outline'}
              run={() => void setSync(!syncEnabled)}
            />
          )}
          {syncEnabled && !error && valleyStatus !== 'busy' && (
            <Link label="Actualizar misiones" icon="sync-outline" run={() => void sync()} />
          )}
        </>
      )}
      {!!trail.localCopies?.length && (
        <>
          <Link
            label={
              copies ? 'Ocultar respuestas adicionales' : 'Ver respuestas de intentos duplicados'
            }
            run={() => view(!copies)}
          />
          {copies &&
            trail.localCopies.map((c) => (
              <View key={c.id + '-' + c.at}>
                <Text style={u.note}>
                  {QUESTS.find((q) => q.id === c.id)?.title} ·{' '}
                  {new Date(c.at).toLocaleString('es-ES')}
                </Text>
                <Text style={u.body}>{c.answer}</Text>
              </View>
            ))}
        </>
      )}
    </View>
  );
}
