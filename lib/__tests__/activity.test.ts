import { activityReport, asLocalDate, calendarDay, calendarWindow } from '../activity';
import { freshTrail, type Entry } from '../trail';
import { QUESTS } from '../../constants/quests';

const time = (day: number, hour = 12) => new Date(2026, 2, day, hour).getTime();

describe('Calendario de práctica', () => {
  it('agrupa por día local y conserva la continuidad al cambiar la hora', () => {
    expect(calendarDay(time(30, 0)) - calendarDay(time(29, 0))).toBe(1);
    expect(calendarDay(time(29, 23))).toBe(calendarDay(time(29, 0)));
    expect(asLocalDate(calendarDay(time(29, 0))).getTime()).toBe(time(29));
    expect(calendarDay(time(1)) - calendarDay(time(0))).toBe(1);
  });

  it('cuenta actividades distintas el mismo día una sola vez para la racha', () => {
    const item: Entry = {
      started: time(27), at: time(27), answer: '', skipped: true, checks: [], choice: 1,
      reviews: [{ at: time(28), answer: '', skipped: true, checks: [] }],
    };
    const state = {
      records: { [QUESTS[0].id]: item },
      practices: [time(28, 17), time(28, 19), time(29), time(30, 15), NaN],
    };
    const report = activityReport(state, 'guest', [], time(30));
    expect(report.days.get(calendarDay(time(28)))).toEqual({
      mission: 0, review: 1, practice: 2, classic: 0, total: 3,
    });
    expect(report.days.size).toBe(3);
    expect(report.streak).toBe(3);
    expect(report.best).toBe(3);
    expect(activityReport(state, 'guest', [], time(32)).streak).toBe(0);
  });

  it('separa la mejor racha de la actual y permite empezar sin datos', () => {
    const empty = activityReport(freshTrail(), null, [], time(30));
    expect(empty.earliest).toBe(empty.today);
    expect(empty.streak).toBe(0);
    expect(empty.best).toBe(0);
    const state = { records: {}, practices: [30, 25, 26, 24].map(day => time(day)) };
    const report = activityReport(state, 'guest', [], time(30));
    expect(report.streak).toBe(1);
    expect(report.best).toBe(3);
  });

  it('filtra la caché antigua por usuario, sesión, fecha y procedencia', () => {
    const row = { user_id: 'a', id: 'one', finished_at: new Date(time(30)).toISOString() };
    const sessions = [row, row, { ...row, user_id: 'b', id: 'two' },
      { ...row, user_id: 'local', id: 'three' }, { ...row, id: 'four', finished_at: 'mal' }];
    const calc = (owner: string) => activityReport(freshTrail(), owner, sessions, time(30));
    expect(calc('guest').days.size).toBe(0);
    expect(calc('local').days.size).toBe(0);
    expect(calc('a').days.get(calendarDay(time(30)))?.classic).toBe(1);
  });

  it('alinea de lunes a domingo y pagina sin saltos', () => {
    const today = calendarDay(time(30));
    const current = calendarWindow(today, 8, 0);
    const prior = calendarWindow(today, 8, 1);
    expect(current.last).toBe(today);
    expect(current.weeks[7][0]).toBe(today);
    expect(prior.last + 1).toBe(current.first);
    expect(asLocalDate(prior.first).getDay()).toBe(1);
    expect(asLocalDate(prior.last).getDay()).toBe(0);
  });
});

it('suma días de práctica local sin inflar la racha ni las misiones',()=>{
 const report=activityReport(freshTrail(),'guest',[],time(12),[time(11),time(12,9),time(12,11)]);
 expect(report.streak).toBe(2);
 expect(report.days.get(report.today)).toMatchObject({practice:2,mission:0,total:2});
});
