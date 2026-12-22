import { useDevice } from '../../lib/offline';
import { OfflineStatus } from './OfflineStatus';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { QUESTS } from '../../constants/quests';
import { useReader, useReaderSettings } from '../../store/useReaderSettings';
import { useTrainingStatus, useDetourStatus, refreshTraining } from '../../store/useTrainingSync';
import { useLearningStatus } from '../../store/useLearningSync';
import { useAccountStatus, refreshAccount } from '../../store/useAccountSync';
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
  const online = useDevice((s) => s.online);
  const training = !!useReader().trainingSync;
  const failed = useReaderSettings((s) => s.failed);
  const save = useReaderSettings((s) => s.save);
  const cloud = useTrainingStatus();
  const account = useAccountStatus();
  const detours = useDetourStatus();
  const learning = useLearningStatus();
  const learningStatus = failed
    ? 'storage'
    : !training
      ? 'off'
      : learning.owner === owner
        ? learning.status
        : 'busy';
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
  const detourStatus = failed
    ? 'storage'
    : !training
      ? 'off'
      : detours.owner === owner
        ? detours.status
        : 'busy';
  const valleyStatus = error ? 'storage' : syncStatus;
  const accountStatus = account.owner === owner ? account.status : 'off';
  const complete =
    online &&
    learningStatus === 'ok' &&
    detourStatus === 'ok' &&
    trainingStatus === 'ok' &&
    valleyStatus === 'ok' &&
    accountStatus === 'ok';
  const busy =
    learningStatus === 'busy' ||
    detourStatus === 'busy' ||
    trainingStatus === 'busy' ||
    valleyStatus === 'busy' ||
    accountStatus === 'busy';
  const both = training && syncEnabled;
  const run = () => {
    if (useTrail.getState().owner !== owner) return;
    void refreshAccount(owner);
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
        Al iniciar sesión se recuperan tu progreso, XP, compras y biblioteca. Puedes pausar los
        mundos en este dispositivo y reactivarlos cuando quieras.
      </Text>
      {online && <OfflineStatus />}
      <View accessibilityLiveRegion="polite" style={{ gap: 8 }}>
        <Text style={u.note}>
          <Text style={{ fontFamily: font.bodyBold, color: ink }}>Cuenta y compras · </Text>
          {accountStatus === 'off'
            ? 'Por actualizar'
            : accountStatus === 'pending'
              ? 'Pendiente. Se reintentará automáticamente.'
              : statusText(accountStatus, account.syncedAt)}
        </Text>
        <Text style={u.note}>
          <Text style={{ fontFamily: font.bodyBold, color: ink }}>Mundos y ejercicios · </Text>
          {statusText(trainingStatus, cloud.syncedAt)}
        </Text>
        <Text style={u.note}>
          <Text style={{ fontFamily: font.bodyBold, color: ink }}>Aprendizaje y clases · </Text>
          {statusText(learningStatus, learning.syncedAt)}
        </Text>
        <Text style={u.note}>
          <Text style={{ fontFamily: font.bodyBold, color: ink }}>Retos opcionales · </Text>
          {statusText(detourStatus, detours.syncedAt)}
        </Text>
        <Text style={u.note}>
          <Text style={{ fontFamily: font.bodyBold, color: ink }}>Misiones del valle · </Text>
          {statusText(valleyStatus, syncedAt)}
        </Text>
      </View>
      {(!both || expanded) && (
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
      {(!both || failed || error) && accountStatus !== 'busy' && (
        <Link
          label="Actualizar solo mi cuenta"
          icon="sync-outline"
          run={() => void refreshAccount(owner)}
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
            Pausar detiene el intercambio en este dispositivo y conserva los datos ya guardados. El
            tamaño de letra y el mundo que estás viendo se eligen en cada dispositivo.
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
