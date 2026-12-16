import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { QUESTS } from '../../constants/quests';
import { useTrail } from '../../store/useTrail';
import { Button, Link, u } from './ui';

export function SyncPanel() {
  const owner = useTrail(s=>s.owner);
  return owner && owner !== 'guest' && owner !== 'local' ? <Panel key={owner}/> : null;
}

function Panel() {
  const {ready,error,syncEnabled,syncStatus,syncedAt,sync,setSync,trail} = useTrail();
  const [expanded,show]=useState(false);
  const [copies,view]=useState(false);
  if (!ready) return null;
  const messages = {
    off:'Solo en este dispositivo',
    busy:'Sincronizando…',
    paused:'La sincronización continuará al terminar o descartar la misión pendiente.',
    pending:'Sin confirmar. El progreso queda aquí. Volveremos a intentarlo con conexión.',
    unavailable:'Tu cuenta aún no tiene acceso a la sincronización. Tus misiones siguen guardadas aquí.',
    storage:'No se pudo guardar tu preferencia. Compruébala al volver a abrir la app.',
    ok:'Última sincronización · '+(syncedAt ? new Date(syncedAt).toLocaleString('es-ES') : ''),
  };
  return <View style={u.card}>
    <Text style={u.label}>Progreso entre dispositivos</Text>
    <Text accessibilityLiveRegion="polite" style={u.body}>
      {error?'El almacenamiento local no responde. Se ha pausado la sincronización.':messages[syncStatus]}
    </Text>
    <Link icon={expanded?'chevron-up':'cloud-outline'}
      label={expanded?'Cerrar opciones':syncEnabled?'Gestionar sincronización':'Cómo sincronizar'}
      run={()=>show(!expanded)}/>
    {expanded&&<>
      <Text style={u.note}>Al activar, se combinan las misiones terminadas, los repasos y las prácticas de tu cuenta. Se guardan en Supabase sus fechas, las ideas que marcaste, las omisiones y el acierto. Los textos, el audio, las opciones elegidas y los borradores quedan fuera.</Text>
      <Text style={u.note}>Actívalo en cada dispositivo. Si coinciden dos intentos, cuenta el primero válido. El otro suma práctica. Pausar detiene los próximos envíos desde aquí y conserva los datos ya guardados.</Text>
      {!error&&syncStatus!=='busy'&&syncStatus!=='paused'&&<Button secondary icon="sync-outline"
        label={syncEnabled?'Sincronizar ahora':'Activar y combinar'} run={()=>syncEnabled?void sync():void setSync(true)}/>}
      {(syncEnabled||syncStatus==='storage')&&<Link label="Pausar en este dispositivo" icon="pause-circle-outline" run={()=>void setSync(false)}/>}
    </>}
    {!!trail.localCopies?.length&&<>
      <Link label={copies?'Ocultar respuestas adicionales':'Ver respuestas de intentos duplicados'} run={()=>view(!copies)}/>
      {copies&&trail.localCopies.map(c=><View key={c.id+'-'+c.at}>
        <Text style={u.note}>{QUESTS.find(q=>q.id===c.id)?.title} · {new Date(c.at).toLocaleString('es-ES')}</Text>
        <Text style={u.body}>{c.answer}</Text>
      </View>)}
    </>}
  </View>;
}
