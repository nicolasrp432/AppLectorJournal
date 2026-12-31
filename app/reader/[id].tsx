import { ReadingReflection } from '../../components/flashcards/ReadingReflection';
import { readWindow, type Passage } from '../../lib/readingReflection';
import { useDevice } from '../../lib/offline';
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, Pressable, ScrollView, StyleSheet,
  NativeSyntheticEvent, NativeScrollEvent, ActivityIndicator,
  FlatList, useWindowDimensions, Platform, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Icon as Ionicons } from '../../components/ui/Icon';

import { useLibraryStore } from '../../store/useLibraryStore';
import { useProfileStore } from '../../store/useProfileStore';
import { usePrefsStore } from '../../store/usePrefsStore';
import type { QuizQuestion } from '../../store/useQuizCacheStore';
import { shuffleQuestions } from '../../lib/assessment';
import { ensureQuizForText, quizSliceFromContent } from '../../lib/quiz';
import { StoryReader } from '../../components/quests/StoryReader';
import { Link,Button,u } from '../../components/quests/ui';
import { useReader } from '../../store/useReaderSettings';
import { useTrail } from '../../store/useTrail';
import { Guide } from '../../components/quests/Guide';
import { useAppearance } from '../../components/quests/useAppearance';
import { PushButton } from '../../components/ui/PushButton';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { XPBanner } from '../../components/ui/XPBanner';
import { COLORS } from '../../constants/colors';
import { FONTS } from '../../constants/typography';

type ReaderPhase = 'setup' | 'reading' | 'quiz' | 'done';
type ReadMode = 'rsvp' | 'scroll' | 'page';

const serif=Platform.OS==='android'?'serif':'Georgia';
// RSVP (palabra a palabra) se limita para textos largos: leer un libro entero
// así no es agradable y conviene proteger el rendimiento. Para libros está el
// modo "Páginas".

const PAGE_WORDS = 280; // palabras por página en el modo paginado


export default function ReaderScreen() {
  const {width: PAGE_W} = useWindowDimensions();
  const {accent:ACCENT,paper,avatar}=useAppearance();
  const [quizRequested,setQuizRequested]=useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const scrollMetrics = useRef({height:0, content:0, start:0, restored:false});
  const restore = () => {
    const m = scrollMetrics.current;
    if (m.restored || !m.height || !m.content) return;
    m.restored = true;
    scrollRef.current?.scrollTo({y: Math.max(0, m.content - m.height) * m.start, animated:false});
  };
  const { id, mode: entryMode } = useLocalSearchParams<{ id: string; mode?: string }>();
  const { get, update, ensureContent } = useLibraryStore();
  const { addXP } = useProfileStore();
  const prefs = usePrefsStore(s => s.prefs);
  const defaultWpm = prefs?.wpm_default;

  const isDyslexia = prefs?.dyslexia_font ?? false;
  const fontSize = prefs?.font_size || 16;
  const lineHeight = isDyslexia ? Math.round(fontSize * 1.8) : Math.round(fontSize * 1.5);
  const letterSpacing = isDyslexia ? 1.5 : undefined;

  let fontBg = 'Lexend_400Regular';
  let fontHeading = 'Nunito_900Black';

  if (isDyslexia) {
    fontBg = 'Georgia';
    fontHeading = 'Georgia';
  } else {
    const family = prefs?.font_family ?? 'Lexend';
    if (family === 'Nunito') {
      fontBg = 'Nunito_700Bold';
      fontHeading = 'Nunito_900Black';
    } else if (family === 'Georgia') {
      fontBg = 'Georgia';
      fontHeading = 'Georgia';
    }
  }

  const reader=useReader();
  const owner=useTrail(s=>s.owner);
  const item=get(id??'');
  const book=item?.user_id===owner ? item : undefined;
  const [studio,openStudio]=useState(entryMode==='studio');
  const position=useRef<number|null>(null);
  const [reflection,reflect]=useState<Passage|null>(null);
  const startedAt=useRef<number|null>(null);
  const remember=React.useCallback((i:number)=>{
    position.current=i;
    if(startedAt.current===null||i<startedAt.current)startedAt.current=i;
  },[]);

  const [phase, setPhase] = useState<ReaderPhase>('setup');
  const [mode, setMode] = useState<ReadMode>('scroll');
  const [wpm, setWpm] = useState(defaultWpm || 250);
  const [wordIdx, setWordIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const pageListRef = useRef<FlatList>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);

  // Quiz state variables
  const [activeQuiz, setActiveQuiz] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const startRef = useRef(Date.now());
  const hasScrollStarted = useRef(false);
  const scrollStartRef = useRef(Date.now());

  const words = React.useMemo(
    () => (book?.content ? book.content.split(/\s+/).filter(Boolean) : []),
    [book?.content],
  );

  // Los tres modos usan la extensión completa del texto.
  const rsvpWords = words;

  // Páginas para el modo "libro" (página a página).
  const pages = React.useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < words.length; i += PAGE_WORDS) {
      out.push(words.slice(i, i + PAGE_WORDS).join(' '));
    }
    return out.length ? out : [''];
  }, [words]);

  // Progreso unificado para los tres modos (0..1).
  const computeProgress = () =>
    mode === 'scroll'
      ? scrollPct
      : mode === 'page'
        ? (pages.length > 0 ? Math.min(1, (pageIdx + 1) / pages.length) : 0)
        : (rsvpWords.length > 0 ? Math.min(1, wordIdx / rsvpWords.length) : 0);

  const online=useDevice(s=>s.online);
  const [unavailable,missing]=useState(false);
  const [retry,reload]=useState(0);
  const journalEntry = !!book && /^ll_[a-f0-9]{32}$/.test(book.id) && book.kind==='book' && !book.words;
  const target=journalEntry?undefined:book?.id;
  useEffect(()=>{
    if(!target)return;
    let active=true;
    missing(false);
    ensureContent(target).then(text=>{if(active)missing(!text);}).catch(()=>{if(active)missing(true);});
    return ()=>{active=false;};
  },[target,online,retry,ensureContent]);

  // A phone can suspend the tab without the reader tapping Back.
  const cursor=useRef(0);
  cursor.current=phase==='reading'?computeProgress():0;
  useEffect(()=>{
    if(!target||!words.length||typeof document==='undefined')return;
    let last=-1;
    const checkpoint=()=>{
      if(useTrail.getState().owner!==owner)return;
      const progress=studio?(position.current??0)/words.length:cursor.current;
      if(progress<=0||progress===last)return;
      last=progress;
      void update(target,{progress:Math.min(1,progress),last_read_at:new Date().toISOString()});
    };
    const hidden=()=>{if(document.hidden)checkpoint();};
    const timer=setInterval(checkpoint,15000);
    document.addEventListener('visibilitychange',hidden);
    window.addEventListener('pagehide',checkpoint);
    return ()=>{
      clearInterval(timer);
      document.removeEventListener('visibilitychange',hidden);
      window.removeEventListener('pagehide',checkpoint);
    };
  },[owner,studio,target,words.length,update]);

  // Modo solo-quiz: lanzar el quiz de comprensión sin leer primero (desde la
  // biblioteca, ?mode=quiz). Espera a que el contenido esté cargado.
  const quizOnlyStarted = useRef(false);
  useEffect(() => {
    if (!online || entryMode !== 'quiz' || quizOnlyStarted.current || !book?.content) return;
    quizOnlyStarted.current = true;
    (async () => {
      setLoadingQuiz(true);
      setPhase('quiz');
      try {
        const qs = await ensureQuizForText(book.id, quizSliceFromContent(book.content), 3);
        if (qs.length > 0) { setActiveQuiz(shuffleQuestions(qs)); setQIdx(0); setQuizScore(0); }
        else { setPhase('setup'); }
      } catch {
        setPhase('setup');
      } finally {
        setLoadingQuiz(false);
      }
    })();
  }, [entryMode, book?.content,online]);

  // Resume RSVP from saved progress position
  const resumeWordIdx = React.useMemo(
    () => Math.floor((book?.progress ?? 0) * words.length),
    [book?.progress, words.length],
  );

  const msPerWord = (60 / wpm) * 1000;

  // RSVP engine
  useEffect(() => {
    if (!playing || mode !== 'rsvp' || phase !== 'reading') return;
    if (wordIdx >= rsvpWords.length) {
      setPlaying(false);
      finishSession();
      return;
    }
    const t = setTimeout(() => setWordIdx(i => i + 1), msPerWord);
    return () => clearTimeout(t);
  }, [wordIdx, playing, msPerWord, mode, rsvpWords.length, phase]);

  const getReadSlice = () => {
    if (!book?.content) return '';
    if (mode === 'scroll') {
      const end = Math.floor(scrollPct * book.content.length);
      const start = Math.max(0, end - 3000); // last 3000 characters
      return book.content.substring(start, end).trim();
    } else if (mode === 'page') {
      const readWords = (pageIdx + 1) * PAGE_WORDS;
      const start = Math.max(0, readWords - 500);
      return words.slice(start, readWords).join(' ').trim();
    } else {
      const currentWordCount = Math.min(wordIdx, rsvpWords.length);
      const start = Math.max(0, currentWordCount - 500);
      return rsvpWords.slice(start, currentWordCount).join(' ').trim();
    }
  };

  const finishSession = async () => {
    const visibleAll=mode==='scroll'&&scrollMetrics.current.height>0&&scrollMetrics.current.content<=scrollMetrics.current.height+1;
    const progress = visibleAll ? 1 : computeProgress();
    if(visibleAll) setScrollPct(1);
    const slice = visibleAll ? (book?.content??'').slice(-3000) : getReadSlice();
    if(book && entryMode!=='quiz'){
      const end=mode==='page'?(pageIdx+1)*PAGE_WORDS:mode==='rsvp'?wordIdx:Math.floor(progress*words.length);
      reflect(readWindow(book.id,words,startedAt.current??0,end));
    }
    const sliceWords = slice.split(/\s+/).filter(Boolean).length;

    if (book?.id && progress > 0) {
      update(book.id, {
        progress,
        last_read_at: new Date().toISOString(),
      });
    }

    if (online && quizRequested && book && sliceWords >= 40) {
      setLoadingQuiz(true);
      setPhase('quiz');
      try {
        const qs = await ensureQuizForText(book.id, slice, 3);
        if (qs.length > 0) {
          setActiveQuiz(shuffleQuestions(qs));
          setQIdx(0);
          setQuizScore(0);
        } else {
          completeSessionXP(progress, 0);
        }
      } catch (err: any) {
        console.warn('AI Quiz generation failed, bypassing to done phase:', err);
        completeSessionXP(progress, 0);
      } finally {
        setLoadingQuiz(false);
      }
    } else {
      completeSessionXP(progress, 0);
    }
  };

  const completeSessionXP = (progress: number, score: number) => {
    const baseXP = Math.floor(50 * progress);
    const bonusXP = score * 15; // +15 XP bonus per correct answer
    const totalXP = baseXP + bonusXP;
    setXpEarned(totalXP);

    if (book?.id && progress > 0) {
      addXP(totalXP);
    }

    setPhase('done');
    if (totalXP > 0) setShowBanner(true);
  };

  const handleAnswerSelect = (oi: number) => {
    setPicked(oi);
    setShowFeedback(true);
    const isCorrect = activeQuiz[qIdx].correct === oi;
    if (isCorrect) {
      setQuizScore(s => s + 1);
    }

    setTimeout(() => {
      setPicked(null);
      setShowFeedback(false);

      if (qIdx + 1 >= activeQuiz.length) {
        const finalScore = quizScore + (isCorrect ? 1 : 0);
        completeSessionXP(computeProgress(), finalScore);
      } else {
        setQIdx(idx => idx + 1);
      }
    }, 1500);
  };

  const handleBack = () => {
    const progress = computeProgress();
    if (phase === 'reading' && book?.id) {
      update(book.id, {
        progress,
        last_read_at: new Date().toISOString(),
      });
    }
    router.back();
  };

  const startReading = (restart=false) => {
    const saved = restart ? 0 : (book?.progress ?? 0);
    startedAt.current=mode==='page'?Math.min(pages.length-1,Math.floor(saved*pages.length))*PAGE_WORDS:Math.floor(saved*words.length);
    scrollMetrics.current = {height:0,content:0,start:saved,restored:false};
    startRef.current = Date.now();
    setWordIdx(restart ? 0 : resumeWordIdx);
    setScrollPct(saved);
    setPageIdx(Math.min(pages.length - 1, Math.floor(saved * pages.length)));
    setPhase('reading');
    if (mode === 'rsvp') setPlaying(true);
  };

  const goPage = (i: number) => {
    const clamped = Math.max(0, Math.min(pages.length - 1, i));
    setPageIdx(clamped);
    pageListRef.current?.scrollToIndex({ index: clamped, animated: true });
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!hasScrollStarted.current) {
      hasScrollStarted.current = true;
      scrollStartRef.current = Date.now();
    }
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const maxScroll = contentSize.height - layoutMeasurement.height;
    if (maxScroll > 0) {
      setScrollPct(Math.max(0, Math.min(1, contentOffset.y / maxScroll)));
    }
  };

  const entered = useRef<string | null>(null);
  useEffect(() => {
    if (entryMode !== 'direct' || !book?.content || journalEntry ||
        phase !== 'setup' || entered.current === book.id) return;
    entered.current = book.id;
    startReading(book.progress >= 1);
  });

  if (!book) {
    return (
      <SafeAreaView style={[styles.safe,{backgroundColor:paper}]}>
        <View style={styles.emptyCenter}>
          <Text style={styles.emptyText}>Libro no encontrado</Text>
          <Pressable onPress={() => router.back()} style={styles.backLink}>
            <Text style={styles.backLinkText}>← Volver</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if(journalEntry)return <SafeAreaView style={[styles.safe,{backgroundColor:paper}]}>
    <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center',padding:24}}>
      <View style={{width:'100%',maxWidth:540,gap:16}}>
        <Text style={u.note}>MI BIBLIOTECA · LECTORLAB</Text>
        <Text style={u.h2}>{book.title}</Text>
        {!!book.author&&<Text style={u.body}>{book.author}</Text>}
        <ProgressBar value={book.progress} color="#25624f" height={8}/>
        <Text style={u.body}>{Math.round(book.progress*100)} % leído</Text>
        <Text style={u.note}>Esta ficha acompaña la lectura de tu propio ejemplar. Consulta tu plan, apuntes y repasos en la Academia con la misma cuenta.</Text>
        <Button label="Abrir mi ficha" run={()=>router.push({pathname:'/aula',params:{vista:'ficha-'+book.id}})}/>
        <Link icon="arrow-back" label="Biblioteca" run={()=>router.replace('/(tabs)/libros')}/>
      </View>
    </ScrollView>
  </SafeAreaView>;

  if(!book.content)return <SafeAreaView style={[styles.safe,{backgroundColor:paper}]}>
    <View style={[styles.emptyCenter,{gap:16,padding:24}]}>
      <Text style={u.h2}>{book.title}</Text>
      <Text style={u.body}>{!unavailable?'Abriendo lectura…':online?'No se pudo abrir esta lectura. Comprueba tu conexión.':'Este libro no está descargado. Cuando tengas internet, descárgalo en Biblioteca.'}</Text>
      {unavailable&&online&&<Button label="Intentar de nuevo" run={()=>reload(n=>n+1)}/>}
      <Link icon="arrow-back" label="Biblioteca" run={()=>router.replace('/(tabs)/libros')}/>
    </View>
  </SafeAreaView>;

  if(owner&&reflection&&reflection.origin.bookId===book.id&&(studio||phase==='done')){
    return <ReadingReflection owner={owner} title={book.title} passage={reflection}
      exitLabel={studio?'Volver a Biblioteca':'Ver mi sesión'}
      close={()=>{reflect(null);if(studio)handleBack()}}/>;
  }
  if(studio && book.content && words.length>0){
    const savePosition=(complete=false)=>{
      const progress=complete?1:Math.min(1,(position.current??0)/words.length);
      if(complete||progress>0)void update(book.id,{progress,last_read_at:new Date().toISOString()});
      position.current=null;
    };
    return <SafeAreaView style={{flex:1,backgroundColor:paper}}>
      <ScrollView contentContainerStyle={{width:'100%',maxWidth:680,alignSelf:'center',paddingHorizontal:16,paddingBottom:36,gap:16}}>
        <View style={u.between}>
          <Link icon="arrow-back" label="Biblioteca" run={()=>{savePosition();handleBack()}}/>
          <Link icon="options-outline" label="Sesión clásica" run={()=>{savePosition();openStudio(false)}}/>
        </View>
        <Text style={u.h2} numberOfLines={2}>{book.title}</Text>
        <StoryReader key={book.id} text={book.content} size={reader.size} spaced={reader.spaced||isDyslexia}
          initial="guide" initialWord={book.progress>=1?0:Math.floor(book.progress*words.length)}
          onPosition={remember}
          onFinishReading={end=>{
            const passage=readWindow(book.id,words,startedAt.current??0,end);
            if(!passage)return;
            position.current=end;
            savePosition();
            reflect(passage);
          }}/>
        <Button secondary label="Marcar como leído" icon="checkmark" run={()=>{savePosition(true);handleBack()}}/>
      </ScrollView>
    </SafeAreaView>;
  }

  if (entryMode === 'direct' && phase === 'setup' && entered.current !== book.id)
    return <View style={[styles.safe,{backgroundColor:paper}]} />;

  // ── Setup phase ──────────────────────────────────────────────────────────────
  if (phase === 'setup') {
    const hasContent = !!book.content && words.length > 0;
    return (
      <SafeAreaView style={[styles.safe,{backgroundColor:paper}]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backBtn} hitSlop={8}>
            <Ionicons name="arrow-back" size={20} color={COLORS.ink} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.setupScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.mascotRow}>
            <Guide name={avatar} size={86}/>
          </View>

          <Text style={styles.bookTitle} numberOfLines={2}>{book.title}</Text>
          {book.author && <Text style={styles.bookAuthor}>{book.author}</Text>}

          {hasContent ? (
            <>
              <Text style={styles.bookMeta}>
                {words.length.toLocaleString()} palabras
                {book.progress && book.progress > 0
                  ? ` · ${Math.round(book.progress * 100)}% leído`
                  : ''}
              </Text>

              <View style={{gap:8,marginBottom:20}}>
                <Button label="Abrir lector inmersivo" icon="book-outline" run={()=>openStudio(true)}/>
                <Text style={u.note}>Libre, páginas, guía, bloques o palabra fija. Puedes cambiar de modo sin salir del texto.</Text>
              </View>
              {/* Mode selector */}
              <Text style={styles.sectionLabel}>Modo de lectura</Text>
              <View style={styles.modeRow}>
                {([
                  { k: 'scroll' as ReadMode, label: 'Libre', desc: 'Texto completo' },
                  { k: 'page' as ReadMode,  label: 'Páginas', desc: 'Una a una' },
                  { k: 'rsvp' as ReadMode,  label: 'Guiada', desc: 'Por palabras' },
                ]).map(m => (
                  <Pressable
                    key={m.k}
                    onPress={() => setMode(m.k)}
                    style={[styles.modePill, mode === m.k && { backgroundColor: ACCENT, borderColor: ACCENT }]}
                  >
                    <Text style={[styles.modePillLabel, mode === m.k && { color: '#fff' }]}>{m.label}</Text>
                    <Text style={[styles.modePillDesc, mode === m.k && { color: '#fff' }]}>{m.desc}</Text>
                  </Pressable>
                ))}
              </View>

              {/* WPM stepper (only for RSVP) */}
              {mode === 'rsvp' && (
                <>
                  <Text style={styles.sectionLabel}>Ritmo de presentación</Text>
                  <View style={styles.wpmRow}>
                    <Pressable
                      onPress={() => setWpm(w => Math.max(100, w - 25))}
                      style={styles.wpmBtn}
                    >
                      <Ionicons name="remove" size={24} color={COLORS.ink} />
                    </Pressable>
                    <View style={styles.wpmDisplay}>
                      <Text style={[styles.wpmValue, { color: ACCENT }]}>{wpm}</Text>
                      <Text style={styles.wpmUnit}>WPM</Text>
                    </View>
                    <Pressable
                      onPress={() => setWpm(w => Math.min(800, w + 25))}
                      style={styles.wpmBtn}
                    >
                      <Ionicons name="add" size={24} color={COLORS.ink} />
                    </Pressable>
                  </View>
                </>
              )}

              {words.length>=40&&<View style={[styles.quizSetting,{borderColor:ACCENT+'35'}]}>
                <View style={{flex:1,gap:5}}>
                  <Text style={{fontFamily:FONTS.bodyBold,color:COLORS.ink}}>Practicar al terminar</Text>
                  <Text style={styles.consent}>Si lo activas, un fragmento de tu lectura se podrá enviar al servicio de IA para crear preguntas.</Text>
                </View>
                <Switch value={quizRequested} onValueChange={setQuizRequested} accessibilityLabel="Practicar al terminar con IA" trackColor={{true:ACCENT}}/>
              </View>}
              <PushButton color={ACCENT} onPress={()=>startReading()}>
                {resumeWordIdx > 0 ? `Continuar (${Math.round((book.progress ?? 0) * 100)}% leído)` : 'Comenzar lectura'}
              </PushButton>
              {resumeWordIdx > 0 && (
                <Pressable
                  onPress={() => startReading(true)}
                  style={{ alignItems: 'center', paddingVertical: 10 }}
                >
                  <Text style={{ fontFamily: FONTS.body, fontSize: 13, color: COLORS.muted }}>
                    Empezar desde el principio
                  </Text>
                </Pressable>
              )}
            </>
          ) : (
            <View style={styles.noContentBox}>
              <Text style={styles.noContentText}>
                Este libro no tiene texto disponible.{'\n'}
                Agrega texto personalizado desde Biblioteca.
              </Text>
              <Pressable onPress={() => router.back()} style={styles.backLink}>
                <Text style={styles.backLinkText}>Volver a Biblioteca</Text>
              </Pressable>
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Reading phase (RSVP) ─────────────────────────────────────────────────────
  if (phase === 'reading' && mode === 'rsvp') {
    const currentWord = rsvpWords[Math.min(wordIdx, rsvpWords.length - 1)] ?? '';
    const progress = rsvpWords.length > 0 ? wordIdx / rsvpWords.length : 0;

    return (
      <View style={[styles.safe,{backgroundColor:paper}]}>
        {/* Top bar */}
        <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.canvas }}>
          <View style={styles.topBar}>
            <Pressable onPress={handleBack} style={styles.backBtn} hitSlop={8}>
              <Ionicons name="arrow-back" size={20} color={COLORS.ink} />
            </Pressable>
            <View style={{ flex: 1, paddingHorizontal: 12 }}>
              <ProgressBar value={progress} color={ACCENT} height={6} />
            </View>
            <Text style={styles.progressText}>{Math.round(progress * 100)}%</Text>
          </View>
        </SafeAreaView>

        {/* RSVP word display */}
        <View style={styles.rsvpContainer}>
          <View style={styles.focusLines}>
            <View style={[styles.focusLine, { backgroundColor: ACCENT }]} />
            <View style={styles.wordBox}>
              <Text style={[styles.rsvpWord, { color: COLORS.ink, fontFamily: fontHeading, fontSize: isDyslexia ? 38 : 36, letterSpacing }]}>
                {currentWord}
              </Text>
            </View>
            <View style={[styles.focusLine, { backgroundColor: ACCENT }]} />
          </View>
          <Text style={styles.rsvpCounter}>{wordIdx}/{rsvpWords.length}</Text>
        </View>

        {/* Controls */}
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: COLORS.white }}>
          <View style={styles.rsvpControls}>
            <Pressable
              onPress={() => setWpm(w => Math.max(100, w - 25))}
              style={styles.wpmBtn}
            >
              <Ionicons name="remove" size={22} color={COLORS.ink} />
            </Pressable>
            <Pressable
              onPress={() => setPlaying(p => !p)}
              style={[styles.playBtn, { backgroundColor: ACCENT }]}
            >
              <Ionicons name={playing ? 'pause' : 'play'} size={24} color="#fff" />
            </Pressable>
            <Pressable
              onPress={() => setWpm(w => Math.min(800, w + 25))}
              style={styles.wpmBtn}
            >
              <Ionicons name="add" size={22} color={COLORS.ink} />
            </Pressable>
            <View style={styles.wpmDisplay}>
              <Text style={[styles.wpmValue, { color: ACCENT }]}>{wpm}</Text>
              <Text style={styles.wpmUnit}>WPM</Text>
            </View>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // ── Reading phase (páginas, tipo libro) ──────────────────────────────────────
  if (phase === 'reading' && mode === 'page') {
    return (
      <View style={[styles.safe,{backgroundColor:paper}]}>
        <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.canvas }}>
          <View style={styles.topBar}>
            <Pressable onPress={handleBack} style={styles.backBtn} hitSlop={8}>
              <Ionicons name="arrow-back" size={20} color={COLORS.ink} />
            </Pressable>
            <View style={{ flex: 1, paddingHorizontal: 12 }}>
              <ProgressBar value={(pageIdx + 1) / pages.length} color={ACCENT} height={6} />
            </View>
            <Text style={styles.progressText}>{pageIdx + 1}/{pages.length}</Text>
          </View>
        </SafeAreaView>

        <FlatList
          ref={pageListRef}
          style={{ flex: 1 }}
          data={pages}
          keyExtractor={(_, i) => String(i)}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={pageIdx}
          getItemLayout={(_, i) => ({ length: PAGE_W, offset: PAGE_W * i, index: i })}
          onScrollToIndexFailed={() => {}}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / PAGE_W);
            if (i !== pageIdx) setPageIdx(Math.max(0, Math.min(pages.length - 1, i)));
          }}
          renderItem={({ item, index }) => (
            <ScrollView
              style={{ width: PAGE_W }}
              contentContainerStyle={styles.pageContent}
              showsVerticalScrollIndicator={false}
            >
              {index === 0 && (
                <>
                  <Text style={styles.bookTitle}>{book.title}</Text>
                  {book.author && <Text style={styles.bookAuthor}>{book.author}</Text>}
                  <View style={styles.divider} />
                </>
              )}
              <Text selectable style={[styles.scrollText, { fontFamily: fontBg, fontSize, lineHeight, letterSpacing }]}>
                {item}
              </Text>
              <View style={{ height: 24 }} />
            </ScrollView>
          )}
        />

        <SafeAreaView edges={['bottom']} style={{ backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.surface }}>
          <View style={styles.pageNav}>
            <Pressable
              onPress={() => goPage(pageIdx - 1)}
              disabled={pageIdx === 0}
              style={[styles.pageNavBtn, pageIdx === 0 && { opacity: 0.35 }]}
            >
              <Ionicons name="chevron-back" size={22} color={COLORS.ink} />
            </Pressable>

            {pageIdx >= pages.length - 1 ? (
              <View style={{ flex: 1 }}>
                <PushButton color={ACCENT} onPress={finishSession}>Terminé de leer</PushButton>
              </View>
            ) : (
              <Text style={styles.pageNavLabel}>Página {pageIdx + 1} de {pages.length}</Text>
            )}

            <Pressable
              onPress={() => goPage(pageIdx + 1)}
              disabled={pageIdx >= pages.length - 1}
              style={[styles.pageNavBtn, pageIdx >= pages.length - 1 && { opacity: 0.35 }]}
            >
              <Ionicons name="chevron-forward" size={22} color={COLORS.ink} />
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // ── Reading phase (scroll) ───────────────────────────────────────────────────
  if (phase === 'reading' && mode === 'scroll') {
    return (
      <View style={[styles.safe,{backgroundColor:paper}]}>
        <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.canvas }}>
          <View style={styles.topBar}>
            <Pressable onPress={handleBack} style={styles.backBtn} hitSlop={8}>
              <Ionicons name="arrow-back" size={20} color={COLORS.ink} />
            </Pressable>
            <View style={{ flex: 1, paddingHorizontal: 12 }}>
              <ProgressBar value={scrollPct} color={ACCENT} height={6} />
            </View>
            <Text style={styles.progressText}>{Math.round(scrollPct * 100)}%</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Opciones de lectura"
              style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}
              onPress={()=>{
                if(scrollPct>0) void update(book.id,{progress:scrollPct,last_read_at:new Date().toISOString()});
                setPhase('setup');
              }}>
              <Ionicons name="options-outline" size={22} color={COLORS.ink} />
            </Pressable>
          </View>
        </SafeAreaView>

        <ScrollView
          ref={scrollRef}
          onLayout={e=>{scrollMetrics.current.height=e.nativeEvent.layout.height; restore();}}
          onContentSizeChange={(_,h)=>{scrollMetrics.current.content=h; restore();}}
          contentContainerStyle={styles.scrollReadContent}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          <Text style={styles.bookTitle}>{book.title}</Text>
          {book.author && <Text style={styles.bookAuthor}>{book.author}</Text>}
          <View style={styles.divider} />
          <Text selectable style={[styles.scrollText, { fontFamily: fontBg, fontSize, lineHeight, letterSpacing }]}>{book.content}</Text>
          <View style={{ height: 100 }} />
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={{ backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.surface }}>
          <View style={{ padding: 16 }}>
            <PushButton color={ACCENT} onPress={finishSession}>
              Terminé de leer
            </PushButton>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // ── Quiz phase ───────────────────────────────────────────────────────────────
  if (phase === 'quiz') {
    if (loadingQuiz) {
      return (
        <SafeAreaView style={[styles.safe,{backgroundColor:paper}]}>
          <View style={styles.quizLoadingBox}>
            <Guide name="swift" size={90}/>
            <ActivityIndicator color={ACCENT} size="large" style={{ marginTop: 24 }} />
            <Text style={styles.quizLoadingText}>Procesando lectura con IA...</Text>
            <Text style={styles.quizLoadingSub}>Diseñando preguntas personalizadas para evaluar tu comprensión lectora.</Text>
          </View>
        </SafeAreaView>
      );
    }

    if (activeQuiz.length > 0) {
      const currentQ = activeQuiz[qIdx];
      return (
        <SafeAreaView style={[styles.safe,{backgroundColor:paper}]}>
          <ScrollView contentContainerStyle={styles.quizScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.quizHeader}>
              <Text style={[styles.eyebrow, { color: ACCENT }]}>Evaluación de Comprensión</Text>
              <Text style={styles.quizProgressText}>Pregunta {qIdx + 1} de {activeQuiz.length}</Text>
            </View>

            <View style={styles.quizCard}>
              <Text style={styles.quizQuestionText}>{currentQ.q}</Text>
            </View>

            <View style={styles.optionsList}>
              {currentQ.opts.map((opt, oi) => {
                const isPicked = picked === oi;
                const isCorrect = currentQ.correct === oi;
                
                let btnStyle = {};
                let textStyle = {};

                if (showFeedback) {
                  if (isCorrect) {
                    btnStyle = { borderColor: '#10B981', backgroundColor: '#10B98115' };
                    textStyle = { color: '#047857', fontFamily: FONTS.headingSemi };
                  } else if (isPicked) {
                    btnStyle = { borderColor: '#EF4444', backgroundColor: '#EF444415' };
                    textStyle = { color: '#B91C1C', fontFamily: FONTS.headingSemi };
                  } else {
                    btnStyle = { opacity: 0.6 };
                  }
                } else if (isPicked) {
                  btnStyle = { borderColor: ACCENT, backgroundColor: ACCENT + '10' };
                }

                return (
                  <Pressable
                    key={oi}
                    disabled={showFeedback}
                    onPress={() => handleAnswerSelect(oi)}
                    style={[styles.optionBtn, btnStyle]}
                  >
                    <View style={styles.optionRow}>
                      <View style={[styles.optionDot, isPicked && { backgroundColor: ACCENT }, showFeedback && isCorrect && { backgroundColor: '#10B981' }, showFeedback && isPicked && !isCorrect && { backgroundColor: '#EF4444' }]}>
                        <Text style={styles.optionDotText}>{String.fromCharCode(65 + oi)}</Text>
                      </View>
                      <Text style={[styles.optionText, textStyle]}>{opt}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </SafeAreaView>
      );
    }
  }

  // ── Done phase ───────────────────────────────────────────────────────────────
  const readPct = Math.round(computeProgress() * 100);

  return (
    <SafeAreaView style={[styles.safe,{backgroundColor:paper}]}>
      <ScrollView contentContainerStyle={styles.doneScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.doneMascot}>
          <Guide name="joy" size={96}/>
        </View>

        <Text style={[styles.doneLabel, { color: ACCENT }]}>¡Sesión completada!</Text>
        <Text style={styles.doneTitle}>{book.title}</Text>

        <View style={styles.statsGrid}>
          <StatCard label="Leído" value={`${readPct}%`} color={ACCENT} />
          <StatCard
            label="Palabras"
            value={Math.round(
              mode === 'scroll' ? scrollPct * words.length
              : mode === 'page' ? Math.min(words.length, (pageIdx + 1) * PAGE_WORDS)
              : Math.min(wordIdx, rsvpWords.length)
            ).toLocaleString()}
            color="#3B82F6"
          />
          <StatCard label="XP" value={`+${xpEarned}`} color="#EAB308" />
          {mode === 'rsvp' && (
            <StatCard label="Ritmo elegido" value={`${wpm} WPM`} color="#F97316" />
          )}
        </View>

        <View style={{ height: 32 }} />
        <PushButton color={ACCENT} onPress={() => router.back()}>
          Volver a Biblioteca
        </PushButton>
        <View style={{ height: 40 }} />
      </ScrollView>

      {showBanner && (
        <XPBanner amount={xpEarned} onDone={() => setShowBanner(false)} />
      )}
    </SafeAreaView>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const opacity = useSharedValue(0);
  React.useEffect(() => { opacity.value = withTiming(1, { duration: 400 }); }, []);
  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[styles.statCard, animStyle]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1},
  quizSetting:{flexDirection:'row',alignItems:'center',gap:12,padding:16,borderWidth:1,borderRadius:16,marginBottom:24,backgroundColor:'#FFFEFA'},
  consent:{fontFamily:FONTS.bodyLight,fontSize:13,lineHeight:20,color:'#526159'},
  header:           { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  topBar:           { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  backBtn:          { width: 38, height: 38, borderRadius: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  backIcon:         { fontSize: 18, color: COLORS.ink },
  progressText:     { fontFamily: FONTS.headingSemi, fontSize: 11, color: COLORS.muted, minWidth: 34, textAlign: 'right' },

  setupScroll:      { padding: 22,width:'100%',maxWidth:620,alignSelf:'center' },
  mascotRow:        { alignItems: 'center', marginBottom: 16 },
  bookTitle:        { fontFamily: serif, fontSize: 32, color: '#122F29', textAlign: 'center', lineHeight: 38, marginBottom: 4 },
  bookAuthor:       { fontFamily: FONTS.body, fontSize: 13, color: COLORS.muted, textAlign: 'center', marginBottom: 4 },
  bookMeta:         { fontFamily: FONTS.body, fontSize: 12, color: COLORS.subtle, textAlign: 'center', marginBottom: 24 },

  sectionLabel:     { fontFamily: FONTS.headingSemi, fontSize: 10, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 10 },
  modeRow:          { flexDirection: 'row', gap: 10, marginBottom: 20 },
  modePill:         { flex: 1, backgroundColor: COLORS.white, borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.border, padding: 12, alignItems: 'center' },
  modePillLabel:    { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.ink },
  modePillDesc:     { fontFamily: FONTS.body, fontSize: 10, color: COLORS.muted, marginTop: 2 },

  wpmRow:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 24 },
  wpmBtn:           { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  wpmBtnText:       { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.ink, lineHeight: 28 },
  wpmDisplay:       { alignItems: 'center', minWidth: 80 },
  wpmValue:         { fontFamily: FONTS.heading, fontSize: 28 },
  wpmUnit:          { fontFamily: FONTS.headingSemi, fontSize: 10, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 1 },

  noContentBox:     { backgroundColor: COLORS.surface, borderRadius: 18, padding: 24, alignItems: 'center', marginTop: 16, gap: 16 },
  noContentText:    { fontFamily: FONTS.body, fontSize: 14, color: COLORS.muted, textAlign: 'center', lineHeight: 22 },
  backLink:         { paddingVertical: 8 },
  backLinkText:     { fontFamily: FONTS.headingSemi, fontSize: 13, color: COLORS.calm, textDecorationLine: 'underline' },

  // RSVP reading
  rsvpContainer:    { flex: 1, alignItems: 'center', justifyContent: 'center' },
  focusLines:       { flexDirection: 'row', alignItems: 'center', gap: 16 },
  focusLine:        { width: 3, height: 48, borderRadius: 2, opacity: 0.6 },
  wordBox:          { minWidth: 220, alignItems: 'center', paddingHorizontal: 12 },
  rsvpWord:         { fontFamily: FONTS.heading, fontSize: 36, textAlign: 'center' },
  rsvpCounter:      { fontFamily: FONTS.body, fontSize: 11, color: COLORS.subtle, marginTop: 24 },
  rsvpControls:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16, paddingBottom: 8 },
  playBtn:          { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  playBtnText:      { fontSize: 22, color: '#fff' },

  // Scroll reading
  scrollReadContent:{ padding: 24, width:'100%',maxWidth:730,alignSelf:'center' },
  divider:          { height: 1, backgroundColor: COLORS.border, marginVertical: 20 },
  scrollText:       { fontFamily: FONTS.bodyLight, fontSize: 16, lineHeight: 28, color: '#1F2937' },
  pageContent:      { width:'100%',maxWidth:730,alignSelf:'center',padding: 24, paddingBottom: 16 },
  pageNav:          { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  pageNavBtn:       { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surface },
  pageNavLabel:     { flex: 1, textAlign: 'center', fontFamily: FONTS.headingSemi, fontSize: 13, color: COLORS.muted },
  longTextHint:     { fontFamily: FONTS.body, fontSize: 12, color: COLORS.muted, marginTop: -2, marginBottom: 12, lineHeight: 17 },

  // Done
  doneScroll:       {width:'100%',maxWidth:700,alignSelf:'center',padding: 24, alignItems: 'center' },
  doneMascot:       { marginBottom: 16 },
  doneLabel:        { fontFamily: FONTS.headingSemi, fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 4 },
  doneTitle:        { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.ink, textAlign: 'center', marginBottom: 24 },
  statsGrid:        { flexDirection: 'row', flexWrap: 'wrap', gap: 10, width: '100%' },
  statCard:         { flex: 1, minWidth: '44%', backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  statValue:        { fontFamily: FONTS.heading, fontSize: 20 },
  statLabel:        { fontFamily: FONTS.headingSemi, fontSize: 10, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 4 },

  // Empty state
  emptyCenter:      { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  emptyText:        { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.muted },

  // Quiz styling
  quizScroll:       {width:'100%',maxWidth:760,alignSelf:'center',padding: 24 },
  quizHeader:       { marginBottom: 20, alignItems: 'center' },
  eyebrow:          { fontFamily: FONTS.headingSemi, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 4 },
  quizProgressText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.muted },
  quizCard:         { backgroundColor: COLORS.white, borderRadius: 20, padding: 24, borderWidth: 1.5, borderColor: COLORS.border, marginBottom: 20, shadowColor: COLORS.ink, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  quizQuestionText: { fontFamily: FONTS.headingSemi, fontSize: 16, lineHeight: 24, color: COLORS.ink },
  optionsList:      { gap: 12 },
  optionBtn:        { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: COLORS.border },
  optionRow:        { flexDirection: 'row', alignItems: 'center', gap: 12 },
  optionDot:        { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center' },
  optionDotText:    { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.ink },
  optionText:       { fontFamily: FONTS.body, fontSize: 14, color: COLORS.ink, flex: 1, lineHeight: 20 },
  
  quizLoadingBox:   { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  quizLoadingText:  { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.ink, marginTop: 16, textAlign: 'center' },
  quizLoadingSub:   { fontFamily: FONTS.body, fontSize: 13, color: COLORS.muted, marginTop: 8, textAlign: 'center', lineHeight: 20 },
});
