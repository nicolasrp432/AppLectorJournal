import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type Lesson, lessonTime } from '../../constants/lessons';
import { font, ink, u } from './ui';

export function LessonFilm({ lesson, onFail }: { lesson: Lesson; onFail: () => void }) {
  const narrow = useWindowDimensions().width < 600;
  const media = useRef<HTMLVideoElement>(null);
  const [chapter, highlight] = useState(0);
  const [started, begin] = useState(false);
  const [ended, finish] = useState(false);
  const [error, warn] = useState(false);
  useEffect(() => {
    const video = media.current;
    const background = () => {
      if (document.hidden) video?.pause();
    };
    document.addEventListener('visibilitychange', background);
    return () => {
      document.removeEventListener('visibilitychange', background);
      video?.pause();
    };
  }, []);
  const play = (at: number) => {
    const video = media.current;
    if (!video) return;
    warn(false);
    video.currentTime = at;
    video.play().catch((e) => {
      if (e.name !== 'AbortError') warn(true);
    });
  };
  return (
    <View style={{ gap: 14 }}>
      <div
        style={{
          position: 'relative',
          background: '#142D25',
          borderRadius: 18,
          overflow: 'hidden',
          aspectRatio: '16 / 9',
          width: '100%',
        }}
      >
        <video
          ref={media}
          aria-label={lesson.title}
          controls={started && !ended}
          playsInline
          preload="metadata"
          style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain' }}
          poster={lesson.poster}
          src={lesson.src}
          onError={onFail}
          onPlay={() => {
            begin(true);
            finish(false);
          }}
          onEnded={() => finish(true)}
          onTimeUpdate={(e) => {
            const time = e.currentTarget.currentTime;
            highlight(lesson.chapters.reduce((selected, c, i) => (c.at <= time ? i : selected), 0));
          }}
        >
          {lesson.captions && (
            <track kind="captions" label="Español" srcLang="es" src={lesson.captions} default />
          )}
        </video>
        {(!started || ended) && (
          <button
            type="button"
            aria-label={ended ? 'Repetir clase' : 'Reproducir clase'}
            onClick={() => play(0)}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              cursor: 'pointer',
              paddingLeft: '10%',
              alignItems: 'center',
              border: 0,
              background: 'linear-gradient(90deg,rgba(8,33,26,0.28), transparent 38%)',
            }}
          >
            <span
              style={{
                display: 'grid',
                placeItems: 'center',
                borderRadius: '50%',
                width: 'clamp(48px, 10vw, 72px)',
                aspectRatio: '1',
                background: '#14382E',
                border: '2px solid #FFF6D6',
                boxShadow: '0 4px 20px #0004',
              }}
            >
              <Ionicons name={ended ? 'refresh' : 'play'} size={25} color="white" />
            </span>
          </button>
        )}
      </div>
      {error && (
        <Text accessibilityRole="alert" style={u.note}>
          Pulsa reproducir de nuevo o consulta la transcripción.
        </Text>
      )}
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
                flexGrow: 1,
                flexBasis: narrow ? '45%' : '21%',
                minHeight: 52,
                justifyContent: 'center',
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 12,
                backgroundColor: selected ? ink : pressed ? '#E2E8DA' : '#F0EDE3',
              })}
            >
              <Text
                style={{
                  fontFamily: font.bodyBold,
                  fontSize: 12,
                  color: selected ? '#FFD78D' : '#84421C',
                }}
              >
                {lessonTime(at)}
              </Text>
              <Text
                style={{ fontFamily: font.bodyBold, fontSize: 14, color: selected ? 'white' : ink }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
