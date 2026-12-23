import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Icon } from '../ui/Icon';
import { lessonTime } from '../../constants/lessons';
import { moduleTones } from '../../constants/course';
import { useAcademy } from '../../store/useAcademy';
import { useStudy } from '../../store/useStudy';
import { useTrail } from '../../store/useTrail';
import type { FilmProps } from './filmProps';
import { font, ink, u } from './ui';

const speeds = [1, 1.25, 1.5, 0.75];
const latest = (moments: readonly { at: number }[], time: number) =>
  moments.reduce((found, m, i) => (m.at <= time + 0.05 ? i : found), 0);

function Control({
  label,
  run,
  on,
  children,
}: {
  label: string;
  run: () => void;
  on?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={on === undefined ? undefined : { selected: on }}
      aria-pressed={on}
      onPress={run}
      style={({ pressed }) => ({
        minWidth: 42,
        height: 44,
        paddingHorizontal: 6,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: on ? '#FFFFFF24' : pressed ? '#FFFFFF1A' : 'transparent',
      })}
    >
      {children}
    </Pressable>
  );
}

export function LessonFilm({ lesson, onFail, auto, room, control, onTime, onEnd }: FilmProps) {
  const narrow = useWindowDimensions().width < 600;
  const media = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const owner = useTrail((s) => s.owner);
  const saved = useAcademy((s) => (owner ? (s.readers[owner]?.[lesson.src]?.second ?? 0) : 0));
  const { sound, captions, speed, set } = useStudy();
  const resume = saved >= lesson.seconds ? 0 : saved;
  const playing = useRef(false);
  const [clock, tick] = useState(resume);
  const [active, activate] = useState(false);
  const [full, fill] = useState(false);
  const checkpoint = React.useCallback(
    (video: HTMLVideoElement) => {
      if (owner && playing.current && !video.error) {
        useAcademy
          .getState()
          .checkpoint(owner, lesson, video.ended ? lesson.seconds : video.currentTime);
      }
    },
    [owner, lesson],
  );
  const [started, begin] = useState(false);
  const [ended, finish] = useState(false);
  const [error, warn] = useState(false);
  const [local, retreat] = useState(!lesson.hosted);
  // Where to pick up again when the hosted film fails halfway.
  const pending = useRef<number | null>(null);
  useEffect(() => {
    const video = media.current;
    const background = () => {
      if (document.hidden) video?.pause();
    };
    const resized = () => fill(!!document.fullscreenElement);
    document.addEventListener('visibilitychange', background);
    document.addEventListener('fullscreenchange', resized);
    return () => {
      document.removeEventListener('visibilitychange', background);
      document.removeEventListener('fullscreenchange', resized);
      if (video) checkpoint(video);
      video?.pause();
    };
  }, [checkpoint]);
  const play = (at: number) => {
    const video = media.current;
    if (!video) return;
    warn(false);
    video.currentTime = at;
    tick(at);
    video.playbackRate = speed;
    video.play().catch((e) => {
      // The browser wants a tap on the player itself: offer the button again.
      if (e.name === 'NotAllowedError') begin(false);
      else if (e.name !== 'AbortError' && (local || !video.error)) warn(true);
    });
  };
  const fail = () => {
    if (local) return onFail();
    pending.current = media.current?.paused === false ? clock : null;
    retreat(true);
  };
  useEffect(() => {
    if (local && pending.current !== null) play(pending.current);
    pending.current = null;
    // Only the change of source restarts the film.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local]);
  const toggle = () => {
    const video = media.current;
    if (!video) return;
    if (!started || ended) play(ended ? 0 : resume);
    else if (video.paused) play(video.currentTime);
    else video.pause();
  };
  useEffect(() => {
    if (auto) play(resume);
    // Once, when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const expand = () => {
    const video = media.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (frame.current?.requestFullscreen)
      void frame.current.requestFullscreen().catch(() => {});
    else video?.webkitEnterFullscreen?.();
  };
  const skip = (delta: number) =>
    play(Math.min(lesson.seconds - 0.5, Math.max(0, (media.current?.currentTime ?? 0) + delta)));
  useEffect(() => {
    if (control) control.current = { seek: play, pause: () => media.current?.pause() };
  });
  useEffect(() => {
    if (media.current) media.current.playbackRate = speed;
  }, [speed]);
  useEffect(() => {
    const track = media.current?.textTracks?.[0];
    if (track) track.mode = captions ? 'showing' : 'hidden';
  }, [captions, started]);

  const keys = useRef<(e: KeyboardEvent) => void>(undefined);
  useEffect(() => {
    keys.current = (e) => {
      const target = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Clicking a control leaves the focus on it: letters must keep working, while Space
      // still presses that control and the arrows still move between tabs.
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      const role = target.getAttribute('role');
      if (e.key === ' ' && (role || /^(BUTTON|A)$/.test(target.tagName))) return;
      if (e.key.startsWith('Arrow') && role === 'tab') return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const act = {
        ' ': toggle,
        k: toggle,
        ArrowLeft: () => skip(-5),
        ArrowRight: () => skip(5),
        f: expand,
        c: () => set({ captions: !captions }),
        m: () => set({ sound: !sound }),
      }[e.key];
      if (!act) return;
      e.preventDefault();
      act();
    };
  });
  useEffect(() => {
    if (!room) return;
    const listen = (e: KeyboardEvent) => keys.current?.(e);
    document.addEventListener('keydown', listen);
    return () => document.removeEventListener('keydown', listen);
  }, [room]);

  const tone = moduleTones[lesson.module ?? 'bases'];
  const chapter = latest(lesson.chapters, clock);
  const played = Math.min(100, (clock / lesson.seconds) * 100);
  return (
    <View style={{ gap: 14 }}>
      <div
        ref={frame}
        style={{
          background: '#0A1613',
          borderRadius: full || (room && narrow) ? 0 : 24,
          overflow: 'hidden',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <style>{`video::cue{background:rgba(6,18,15,.82);color:#fff;font-family:Lexend_500Medium,sans-serif;line-height:1.35}
.film-seek{appearance:none;-webkit-appearance:none;width:100%;height:28px;margin:0;background:transparent;cursor:pointer;display:block}
.film-seek::-webkit-slider-runnable-track{height:6px;border-radius:6px;background:var(--rail)}
.film-seek::-moz-range-track{height:6px;border-radius:6px;background:var(--rail)}
.film-seek::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;margin-top:-5px;border:0}
.film-seek::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:0}
.film-seek:focus-visible{outline:2px solid #fff;outline-offset:2px;border-radius:8px}`}</style>
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 9',
            ...(full ? { flex: '1 1 0', minHeight: 0, aspectRatio: 'auto' } : {}),
          }}
        >
          <video
            ref={media}
            aria-label={lesson.title}
            playsInline
            muted={!sound}
            preload="metadata"
            style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain' }}
            poster={lesson.poster}
            src={local ? lesson.src : lesson.hosted}
            onClick={toggle}
            onError={fail}
            onPlay={() => {
              playing.current = true;
              begin(true);
              finish(false);
              activate(true);
            }}
            onPause={(e) => {
              activate(false);
              checkpoint(e.currentTarget);
            }}
            onEnded={(e) => {
              activate(false);
              checkpoint(e.currentTarget);
              finish(true);
              onEnd?.();
            }}
            onTimeUpdate={(e) => {
              const time = e.currentTarget.currentTime;
              if (playing.current && Math.abs(Math.floor(time) - saved) >= 2)
                checkpoint(e.currentTarget);
              tick(time);
              onTime?.(time);
            }}
          >
            {lesson.captions && (
              <track kind="captions" label="Español" srcLang="es" src={lesson.captions} />
            )}
          </video>
          {(!started || ended) && (
            <button
              type="button"
              aria-label={
                ended || saved >= lesson.seconds
                  ? 'Repetir clase'
                  : resume
                    ? 'Reanudar desde ' + lessonTime(resume)
                    : 'Reproducir clase'
              }
              onClick={() => play(ended ? 0 : resume)}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                cursor: 'pointer',
                padding: narrow ? 14 : 24,
                alignItems: 'flex-end',
                border: 0,
                background: 'linear-gradient(0deg,rgba(4,14,11,0.55), transparent 46%)',
              }}
            >
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  borderRadius: 40,
                  padding: narrow ? '11px 18px 11px 14px' : '15px 26px 15px 20px',
                  background: tone.accent,
                  color: '#10241E',
                  fontFamily: font.bodyBold,
                  fontSize: narrow ? 15 : 18,
                }}
              >
                <Icon
                  name={ended || saved >= lesson.seconds ? 'refresh' : 'play'}
                  size={narrow ? 20 : 24}
                  color="#10241E"
                />
                {ended || saved >= lesson.seconds
                  ? 'Repetir'
                  : resume
                    ? 'Seguir desde ' + lessonTime(resume)
                    : 'Ver clase'}
              </span>
            </button>
          )}
        </div>
        <div style={{ padding: narrow ? '2px 8px 6px' : '6px 16px 10px' }}>
          <input
            className="film-seek"
            type="range"
            min={0}
            max={lesson.seconds}
            step={0.5}
            value={clock}
            aria-label="Momento de la clase"
            aria-valuetext={lessonTime(clock) + ' de ' + lessonTime(lesson.seconds)}
            onChange={(e) => play(Number(e.currentTarget.value))}
            style={
              {
                '--rail': `linear-gradient(90deg,${tone.accent} ${played}%,#FFFFFF33 ${played}%)`,
              } as React.CSSProperties
            }
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: narrow ? 0 : 4 }}>
            <Control label={active ? 'Pausar' : 'Reproducir'} run={toggle}>
              <Icon name={active ? 'pause' : 'play'} size={23} color="#FFFFFF" />
            </Control>
            <Control label="Retroceder 10 segundos" run={() => skip(-10)}>
              <Text style={{ color: 'white', fontFamily: font.bodyBold, fontSize: 14 }}>−10</Text>
            </Control>
            <Text
              numberOfLines={1}
              style={{
                color: '#C9D6CE',
                fontFamily: font.body,
                fontSize: 13,
                flex: 1,
                paddingLeft: 4,
                fontVariant: ['tabular-nums'],
              }}
            >
              {lessonTime(clock)}
              {narrow
                ? ''
                : ' / ' + lessonTime(lesson.seconds) + '  ·  ' + lesson.chapters[chapter].label}
            </Text>
            <Control
              label={sound ? 'Silenciar' : 'Activar el sonido'}
              run={() => set({ sound: !sound })}
            >
              <Icon
                name={sound ? 'volume-high-outline' : 'volume-mute-outline'}
                size={22}
                color="#FFFFFF"
              />
            </Control>
            {lesson.captions && (
              <Control
                label={captions ? 'Quitar subtítulos' : 'Poner subtítulos'}
                on={captions}
                run={() => set({ captions: !captions })}
              >
                <Icon name="captions-outline" size={23} color="#FFFFFF" />
              </Control>
            )}
            <Control
              label={'Velocidad ' + String(speed).replace('.', ',') + '. Cambiar'}
              run={() => set({ speed: speeds[(speeds.indexOf(speed) + 1) % speeds.length] })}
            >
              <Text style={{ color: 'white', fontFamily: font.bodyBold, fontSize: 14 }}>
                {String(speed).replace('.', ',')}×
              </Text>
            </Control>
            <Control label={full ? 'Salir de pantalla completa' : 'Pantalla completa'} run={expand}>
              <Icon name={full ? 'contract-outline' : 'expand-outline'} size={22} color="#FFFFFF" />
            </Control>
          </View>
        </div>
      </div>
      {error && (
        <Text accessibilityRole="alert" style={[u.note, room && { color: '#FFFFFF' }]}>
          Pulsa reproducir de nuevo o consulta el guion.
        </Text>
      )}
      {!room && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {lesson.chapters.map(({ at, label }, i) => {
            const selected = chapter === i;
            return (
              <Pressable
                key={at}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={label + ' desde ' + lessonTime(at)}
                onPress={() => play(at)}
                style={({ pressed }) => ({
                  minHeight: 44,
                  justifyContent: 'center',
                  paddingHorizontal: 14,
                  borderRadius: 22,
                  backgroundColor: selected ? ink : pressed ? '#E2E8DA' : '#F0EFE6',
                })}
              >
                <Text
                  style={{
                    fontFamily: font.bodyBold,
                    fontSize: 13,
                    color: selected ? 'white' : ink,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
