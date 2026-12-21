import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { MascotKey } from '../ui/MascotChar';
import { useReduced } from './ui';

type Shape = { color:string; y:number; path:string };
const cast: Record<MascotKey,Shape> = {
  focus:{color:'#A3C632',y:55,path:'M18 94V42a32 32 0 0 1 64 0v52Q82 104 50 104T18 94'},
  calm:{color:'#72ADD6',y:39,path:'M4 95V58a46 46 0 0 1 92 0v37Q96 102 89 102H73Q66 102 66 95V78a16 16 0 0 0-32 0v17Q34 102 27 102H11Q4 102 4 95Z'},
  joy:{color:'#F5C64C',y:54,path:'M5 57a45 45 0 1 0 90 0a45 45 0 1 0 -90 0'},
  swift:{color:'#F08D48',y:61,path:'M37 20Q50 -1 63 20L93 82Q99 102 81 102H19Q1 102 7 82Z'},
  memo:{color:'#E99B92',y:65,path:'M24 55C22 14 76 9 77 54C105 56 106 100 80 101H22C-5 100 -5 59 24 55'},
  loci:{color:'#B798D3',y:65,path:'M69 8Q62 24 77 44C102 79 80 104 49 104C11 104 1 66 27 42Q37 31 69 8'},
  boss:{color:'#E87761',y:52,path:'M50 6L90 30V80L50 105L10 80V30Z'},
};

// A warm key light and a cooler reflected edge keep the original silhouette legible.
const light: Record<MascotKey, [string,string,string]> = {
  focus:['#F6FFAE','#649938','#3C774B'],
  calm:['#DCF8FF','#4986C5','#42589A'],
  joy:['#FFFAC2','#EF9534','#C7652E'],
  swift:['#FFF0A6','#E55F33','#BD4141'],
  memo:['#FFE6CE','#E46778','#AF4A72'],
  loci:['#F6EAFF','#9465D0','#6556A3'],
  boss:['#FFDEAB','#D54842','#A1354F'],
};

export type GuideMood = 'idle' | 'think' | 'success' | 'retry' | 'read';
type GuideProps = {
  name?: MascotKey;
  size?: number;
  still?: boolean;
  mood?: GuideMood;
  /** Solo para figuras independientes, fuera de otros botones. */
  interactive?: boolean;
  expression?: 'classic' | 'quiet';
};

// Distancias en el espacio del dibujo. El estiramiento conserva la base
// apoyada y se compensa en horizontal para no dar sensación de inflado.
type Pose = [ms: number, x: number, lift: number, tilt: number, stretch: number];
type Gesture = {
  label: string;
  glance: [number, number];
  signature: Pose[];
  jump: number;
};

// A greeting keeps the timing of the character's own gesture. Mirror it toward the tap.
function greet(actor: Gesture, direction: number): Pose[] {
  return actor.signature.map(([ms, x, height, angle, stretch]) => [
    ms, x * direction, height, angle * direction, stretch,
  ]);
}

const gestures: Record<MascotKey, Gesture> = {
  focus: { label:'Focus', glance:[5,0], jump:6,
    signature:[[180,-1,0,-2,-.025],[270,3,1,5,.035],[340,0,0,0,0]] },
  calm: { label:'Calm', glance:[0,2], jump:3,
    signature:[[720,0,0,0,.052],[820,0,0,0,0]] },
  joy: { label:'Joy', glance:[2,-3], jump:11,
    signature:[[140,0,0,0,-.055],[205,0,7,5,.025],[200,0,0,-2,-.04],[215,0,0,0,0]] },
  swift: { label:'Swift', glance:[7,0], jump:7,
    signature:[[155,-4,0,-4,-.02],[200,5,3,7,.01],[190,-1,0,-2,-.02],[190,0,0,0,0]] },
  memo: { label:'Memo', glance:[-4,-3], jump:5,
    signature:[[360,-1,4,-3,.018],[330,1,5,2,.005],[390,0,0,0,0]] },
  loci: { label:'Loci', glance:[-5,1], jump:6,
    signature:[[290,-4,1,-6,.01],[375,3,2,4,0],[320,0,0,0,0]] },
  boss: { label:'Boss', glance:[0,3], jump:4,
    signature:[[200,0,0,0,-.05],[250,0,0,0,.02],[230,0,0,0,0]] },
};

function createRig() {
  const zero = () => new Animated.Value(0);
  return {x:zero(), lift:zero(), tilt:zero(), stretch:zero(), eyeX:zero(), eyeY:zero(), lid:new Animated.Value(1)};
}
type Rig = ReturnType<typeof createRig>;

function animate(rig: Rig, actor: Gesture, mood: GuideMood | 'hello', direction = 1) {
  const { x, lift, tilt, stretch, eyeX, eyeY, lid } = rig;
  const [dx,dy] = actor.glance;
  const side = Math.sign(dx) || 1;
  const move = (value: Animated.Value, toValue: number, duration: number) =>
    Animated.timing(value, {toValue, duration, easing:Easing.inOut(Easing.sin),
      useNativeDriver:Platform.OS !== 'web', isInteraction:false});

  const poses = (...frames: Pose[]) => Animated.sequence(frames.map(([ms,px,h,angle,s]) =>
    Animated.parallel([move(x,px,ms),move(lift,h,ms),move(tilt,angle,ms),move(stretch,s,ms)])));
  const look = (px:number, py:number, ms:number) =>
    Animated.parallel([move(eyeX,px,ms),move(eyeY,py,ms)]);
  const blink = (delay:number) => Animated.sequence([
    move(lid,1,70),Animated.delay(delay),move(lid,.09,72),move(lid,1,115),
  ]);
  const glance = (px:number, py:number, hold:number) =>
    Animated.sequence([look(px,py,155), Animated.delay(hold), look(0,0,235)]);

  // Una sola frase por evento. No hay bucles ni temporizadores en reposo.
  switch (mood) {
    case 'read':
      return Animated.parallel([
        poses([280,0,0,-1,-.01],[460,0,0,1,-.01],[260,0,0,0,0]),
        Animated.sequence([look(-4,3,170),look(4,3,590),look(0,0,220)]),blink(680),
      ]);
    case 'think':
      return Animated.parallel([
        poses([300,0,0,-2*side,-.02],[360,side*2,2,4*side,.02],[440,0,0,0,0]),
        glance(side*5,-4,560),blink(650),
      ]);
    case 'success':
      return Animated.parallel([
        poses([150,0,0,-side*2,-.07],[250,side*2,actor.jump,side*6,.032],
          [215,0,0,-side*2,-.052],[155,0,1,side,.012],[160,0,0,0,0]),
        glance(side*2,-2,180),blink(400),
      ]);
    case 'retry':
      // Un asentimiento de apoyo, sin negar con la cabeza.
      return Animated.parallel([
        poses([300,side,0,3*side,-.045],[315,0,0,0,.02],[300,0,0,0,0]),
        glance(0,4,145),blink(165),
      ]);
    case 'hello':
      return Animated.parallel([
        poses(...greet(actor,direction)),
        glance(direction*Math.max(3,Math.abs(dx)),dy,250),blink(320),
      ]);
    default:
      return Animated.parallel([poses(...actor.signature),glance(dx,dy,255),blink(360)]);
  }
}

export function Guide({name='focus',size=56,still=false,mood='idle',interactive=false,expression='classic'}:GuideProps) {
  const reduced = useReduced();
  const visible=useIsFocused();
  const stopped = reduced || still || !visible;
  const shape = cast[name] ?? cast.focus;
  const actor = gestures[name] ?? gestures.focus;
  const unit = size/112;
  const id = 'guide'+React.useId().replace(/[^a-zA-Z0-9]/g,'');
  const [lit, middle, base] = light[name] ?? light.focus;
  const smiling = mood === 'success';
  const face = '#132C29';
  const rig = useMemo(createRig, []);
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const play = useCallback((action: GuideMood | 'hello', direction?: number) => {
    // Conservar la pose actual al interrumpir un gesto evita saltos al tocar.
    running.current?.stop();
    running.current = animate(rig, actor, action, direction);
    running.current.start();
  }, [rig,actor]);

  useEffect(() => {
    if (stopped) {
      for (const [part,v] of Object.entries(rig)) v.setValue(part==='lid'?1:0);
    } else {
      play(mood);
    }
    return () => {running.current?.stop();running.current=null;};
  }, [rig,play,mood,stopped]);

  // Una respiración breve al entrar. La mirada se mueve por separado y
  // puede interrumpirse al saludar o cambiar de estado.
  const breath=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(stopped||(!interactive&&!(mood==='read'&&size>=84))){breath.setValue(0);return;}
    const ease=(toValue:number,duration:number)=>Animated.timing(breath,{toValue,duration,easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web',isInteraction:false});
    const rest=Animated.sequence([Animated.delay(950),ease(1,1280),ease(0,1490),ease(1,1210),ease(0,1560)]);
    rest.start();
    return ()=>{rest.stop();breath.setValue(0);};
  },[breath,stopped,interactive,mood,size]);
  const motion = useMemo(() => {
    const {x,lift,tilt,stretch,eyeX,eyeY,lid} = rig;
    const px = (value:Animated.Value) => Animated.multiply(value,unit);
    return {
      shadow: {opacity:lift.interpolate({inputRange:[0,12],outputRange:[.32,.09]}),
        transform:[{translateX:px(x)},{scaleX:lift.interpolate({inputRange:[0,12],outputRange:[1,.7]})}]},
      body: {transform:[
        {translateX:px(x)},
        {translateY:Animated.multiply(breath,-.009*size)},
        {scaleY:Animated.add(1,Animated.multiply(breath,.018))},
        {translateY:Animated.multiply(Animated.add(lift,Animated.multiply(stretch,46)),-unit)},
        {rotate:tilt.interpolate({inputRange:[-10,10],outputRange:['-10deg','10deg']})},
        {scaleX:Animated.add(1,Animated.multiply(stretch,-.7))},
        {scaleY:Animated.add(1,stretch)},
      ]},
      eyes: {transform:[{translateX:px(eyeX)},{translateY:px(eyeY)},{scaleY:lid}]},
    };
  },[rig,unit,breath,size]);

  const art = <View style={{width:size,height:size}} accessible={false} pointerEvents="none">
    <Animated.View style={motion.shadow}>
      <Svg width={size} height={size} viewBox="0 0 100 112">
        <Defs>
          <RadialGradient id={id+'shade'}><Stop stopColor="#132C29" offset="0"/><Stop stopColor="#132C29" stopOpacity="0" offset="1"/></RadialGradient>
        </Defs>
        <Ellipse cx={50} cy={103} rx={45} ry={8} fill={'url(#'+id+'shade)'}/>
      </Svg>
    </Animated.View>
    <Animated.View style={[{position:'absolute',width:size,height:size},motion.body]}>
      <Svg width={size} height={size} viewBox="0 0 100 112">
        <Defs>
          <RadialGradient id={id} cx="32%" cy="20%" r="87%">
            <Stop offset="0" stopColor={lit}/>
            <Stop offset=".54" stopColor={shape.color}/>
            <Stop offset=".88" stopColor={middle}/>
            <Stop offset="1" stopColor={base}/>
          </RadialGradient>
          <LinearGradient id={id+'rim'} x1="0%" x2="100%" y1="0%" y2="15%">
            <Stop offset="0" stopColor="white" stopOpacity=".62"/>
            <Stop offset=".12" stopColor="white" stopOpacity="0"/>
            <Stop offset=".84" stopColor="white" stopOpacity="0"/>
            <Stop offset="1" stopColor={lit} stopOpacity=".5"/>
          </LinearGradient>
          <LinearGradient id={id+'top'} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity=".85"/>
            <Stop offset=".18" stopColor="#FFFFFF" stopOpacity="0"/>
            <Stop offset=".84" stopColor={lit} stopOpacity="0"/>
            <Stop offset="1" stopColor={lit} stopOpacity=".45"/>
          </LinearGradient>
        </Defs>
        <Path d={shape.path} fill={'url(#'+id+')'}/>
        <Path d={shape.path} fill={'url(#'+id+'rim)'}/>
        <Path d={shape.path} fill={'url(#'+id+'top)'}/>
      </Svg>
      <Animated.View style={[{position:'absolute',width:size,top:(shape.y-8)*unit,height:unit*16},motion.eyes]}>
        <Svg height={unit*16} width={size} viewBox="0 0 112 16">
          {expression==='quiet' ? (
            <>
              {[46,66].map(cx => smiling ?
                <Path key={cx} d={'M'+(cx-3.6)+' 8 q3.6 3.8 7.2 0'} stroke={face} strokeWidth={2.6} strokeLinecap="round" fill="none"/> :
                <Rect key={cx} x={cx-2.7} y={4.5} width={5.4} height={7} rx={2.7} fill={face}/>
              )}
              {smiling && <Path d="M53 13q3 2 6 0" stroke={face} strokeWidth={1.6} strokeLinecap="round" fill="none"/>}
            </>
          ) : <>
          {[45,67].map(cx=>smiling ?
            <Path key={cx} d={'M'+(cx-5)+' 10q5 -9 10 0'} stroke={face} strokeWidth={4} strokeLinecap="round" fill="none"/> :
            <React.Fragment key={cx}>
              <Rect width="9" height="15" x={cx-4.5} y=".5" rx="4.5" fill={face}/>
              {size>=44&&<Circle cx={cx-1.3} cy={4} r="1.55" fill="white" opacity=".92"/>}
            </React.Fragment>)}
          {size>=50&&name!=='boss'&&<Path d={mood==='think'?'M53 12L58 11':'M53 11Q56 15 59 11'} stroke={face} strokeLinecap="round" strokeWidth="2" fill="none"/>}
          </>}
        </Svg>
      </Animated.View>
    </Animated.View>
  </View>;
  if (!interactive || stopped) return art;
  return <Pressable accessibilityRole="button" accessibilityLabel={'Saludar a '+actor.label}
    accessibilityHint="El personaje responde con un gesto breve."
    style={{width:size,height:size}} hitSlop={Math.max(0,(48-size)/2)}
    onHoverIn={()=>{if(mood==='idle')play('think');}}
    onPress={event=>play('hello',event.nativeEvent.locationX<size/2?-1:1)}>
    {art}
  </Pressable>;
}

export { Wordmark } from './Brand';
