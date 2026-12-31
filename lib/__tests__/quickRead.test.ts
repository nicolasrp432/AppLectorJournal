import type { LibraryItem } from '../../types/db';
import { paperBook, readingOrder } from '../quickRead';

const row = (id: string, progress: number, when: number) => ({
  id, progress, user_id: 'me', last_read_at: new Date(when).toISOString(), kind: 'book', words: 100,
} as LibraryItem);

it('prioriza la lectura reciente, respeta la cuenta y deja los terminados para el final', () => {
  const items = [row('a',.6,100),row('b',.2,200),row('c',1,300),{...row('d',.5,500),user_id:'other'}];
  expect(readingOrder(items,'me').map(x=>x.id)).toEqual(['b','a','c']);
  expect(readingOrder(items,'me',{id:'a',at:201,owner:'me'})[0].id).toBe('a');
  expect(readingOrder(items,'me',{id:'a',at:199,owner:'me'})[0].id).toBe('b');
  expect(readingOrder(items,'me',{id:'a',at:201,owner:'other'})[0].id).toBe('b');
  expect(items[0].progress).toBe(.6);
});

it('abre el reloj solo para fichas vinculadas sin texto', () => {
  const linked = row('ll_'+'a'.repeat(32),0,100);
  expect(paperBook(linked)).toBe(false);
  expect(paperBook({...linked,words:0})).toBe(true);
  expect(paperBook({...linked,words:0,id:'normal'})).toBe(false);
});
