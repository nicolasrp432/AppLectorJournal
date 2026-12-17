import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRewardsStore } from '../../store/useRewardsStore';
import { supabase } from '../supabase';

jest.mock('../supabase',()=>({supabase:{auth:{getSession:jest.fn()},from:jest.fn()}}));
jest.mock('@react-native-async-storage/async-storage',()=>jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../../store/usePrefsStore',()=>({usePrefsStore:{getState:()=>({update:jest.fn()})}}));
jest.mock('../../store/useProfileStore',()=>({useProfileStore:{getState:()=>({profile:null})}}));
jest.mock('../../store/useAchievementsStore',()=>({ACHIEVEMENT_IDS:['streak7']}));

const state=useRewardsStore.getState;
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const login=(id:string)=>{
  (supabase.auth.getSession as jest.Mock).mockResolvedValue({data:{session:{user:{id}}}});
  state().setOwner(id);
};

beforeEach(async()=>{
  state().reset();
  await tick();
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

it('nunca atribuye una compra a la siguiente cuenta y restaura la colección sin conexión',async()=>{
  login('a');
  state().buy('theme-berry',0,'theme');
  login('b');
  await tick();
  expect(supabase.from).not.toHaveBeenCalled();
  expect(state().isOwned('theme-berry')).toBe(false);
  expect(state().equipped.theme).toBe('theme-green');
  login('a');
  await tick();
  expect(state().isOwned('theme-berry')).toBe(true);
  expect(state().equipped.theme).toBe('theme-berry');
});

it('ignora descargas tardías incluso si se vuelve a iniciar la misma cuenta',async()=>{
  login('a');
  let done!: (value:unknown)=>void;
  const response=new Promise(resolve=>{done=resolve;});
  const eq=jest.fn(()=>response);
  (supabase.from as jest.Mock).mockReturnValue({select:()=>({eq})});
  const pending=state().fetchOwned('a');
  await tick();
  expect(eq).toHaveBeenCalledWith('user_id','a');
  login('b');
  login('a');
  done({data:[{reward_id:'theme-night',equipped:true}]});
  await pending;
  expect(state().isOwned('theme-night')).toBe(false);
  expect(state().equipped.theme).toBe('theme-green');
});

it('serializa los cambios de tema y evita enviar selecciones sin propiedad',async()=>{
  login('a');
  const log:string[]=[];
  (supabase.from as jest.Mock).mockImplementation(()=>({
    upsert:async(row:{user_id:string;reward_id:string})=>{
      log.push(row.user_id+'/'+row.reward_id);
      return {error:null};
    },
    update:()=>({eq:()=>({in:async()=>{log.push('otros');return {error:null};}})}),
  }));
  state().equip('theme-night','theme');
  state().buy('theme-lagoon',0,'theme');
  state().buy('theme-berry',0,'theme');
  await tick();
  expect(log).toEqual(['a/theme-lagoon','otros','a/theme-berry','otros']);
  expect(state().equipped.theme).toBe('theme-berry');
});

it('recupera un premio equipado sin mezclar logros ni la caché antigua de otro usuario',async()=>{
  await AsyncStorage.setItem('lectorapp-rewards',JSON.stringify({owned:['theme-night']}));
  login('b');
  (supabase.from as jest.Mock).mockReturnValue({select:()=>({eq:async()=>({
    data:[{reward_id:'theme-lagoon',equipped:true},{reward_id:'streak7',equipped:false}],
  })})});
  await state().fetchOwned('b');
  expect(state().equipped.theme).toBe('theme-lagoon');
  expect(state().owned).not.toContain('streak7');
  expect(state().owned).not.toContain('theme-night');
  state().reset();
  expect(state().isOwned('theme-lagoon')).toBe(false);
});
