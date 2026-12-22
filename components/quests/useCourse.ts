import { academyLessons, academyModules } from '../../constants/lessons';
import { useAcademy } from '../../store/useAcademy';
import { useStudy } from '../../store/useStudy';
import { useTrail } from '../../store/useTrail';

// A lesson counts as seen once it reached the end, here or on another device.
export function useCourse() {
  const owner = useTrail((s) => s.owner) ?? '';
  const watched = useAcademy((s) => s.readers[owner]);
  const study = useStudy((s) => s.readers[owner]);
  const second = (src: string) => watched?.[src]?.second ?? 0;
  const done = (slug: string) => {
    const lesson = academyLessons.find((l) => l.slug === slug)?.lesson;
    return !!study?.[slug]?.done || (!!lesson && second(lesson.src) >= lesson.seconds);
  };
  const seen = academyLessons.filter((l) => done(l.slug)).length;
  const next =
    academyLessons.find((l) => !done(l.slug) && second(l.lesson.src) > 0) ??
    academyLessons.find((l) => !done(l.slug));
  return {
    owner,
    seen,
    total: academyLessons.length,
    next,
    done,
    second,
    favorite: (src: string) => !!watched?.[src]?.favorite,
    entry: (slug: string) => study?.[slug],
    modules: academyModules.map((m) => ({
      ...m,
      seen: m.lessons.filter((l) => done(l.slug)).length,
    })),
  };
}
