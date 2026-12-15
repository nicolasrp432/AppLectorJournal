import { COLORS } from './colors';
import type { MascotKey } from '../components/ui/MascotChar';
import type { ExerciseId } from '../types/db';

type NodeSide = 'left' | 'center' | 'right';
type NodeKind = 'lesson' | 'exercise' | 'chest' | 'boss';

export interface ZoneNode {
  id:      string;
  kind:    NodeKind;
  side:    NodeSide;
  label:   string;
  exId?:   ExerciseId;
  /** Nivel de dificultad fijo del nodo (1..n). Si se omite, usa el nivel adaptativo. */
  level?:  number;
  color:   string;
  locked?: boolean;
}

export const ZONES: { title: string; subtitle: string; color: string; mascot: MascotKey; nodes: ZoneNode[] }[] = [
  {
    title: 'Zona 1', subtitle: 'Diagnóstico y Velocidad',
    color: COLORS.focus, mascot: 'focus',
    nodes: [
      { id: 'z1_s1',      kind: 'exercise', side: 'center', label: 'Test Velocidad', color: COLORS.swift, exId: 'reading_test' },
      { id: 'z1_schulte', kind: 'exercise', side: 'left',   label: 'Schulte 3×3',    color: COLORS.focus, exId: 'schulte', level: 1 },
      { id: 'z1_schulte2',kind: 'exercise', side: 'right',  label: 'Schulte 4×4',    color: COLORS.focus, exId: 'schulte', level: 2 },
      { id: 'z1_s2',      kind: 'exercise', side: 'left',   label: 'Lectura 200',    color: COLORS.swift, exId: 'reading', level: 1 },
      { id: 'z1_chest',   kind: 'chest',    side: 'center', label: 'Cofre',          color: '#EAB308' },
      { id: 'z1_schulte3',kind: 'exercise', side: 'right',  label: 'Schulte 5×5',    color: COLORS.focus, exId: 'schulte', level: 3 },
      { id: 'z1_focal',   kind: 'exercise', side: 'left',   label: 'Lectura Libre',  color: COLORS.joy,   exId: 'freereading', level: 1 },
      { id: 'z1_comp',    kind: 'exercise', side: 'right',  label: 'Comprensión',    color: COLORS.joy,   exId: 'comprehension', level: 1 },
      { id: 'z1_comp2',   kind: 'exercise', side: 'left',   label: 'Comprensión+',   color: COLORS.joy,   exId: 'comprehension', level: 2 },
      { id: 'z1_reading2',kind: 'exercise', side: 'right',  label: 'Lectura 300',    color: COLORS.swift, exId: 'reading', level: 3 },
      { id: 'z1_boss',    kind: 'boss',     side: 'center', label: 'Jefe de Zona',   color: COLORS.boss,  exId: 'boss', level: 1 },
    ],
  },
  {
    title: 'Zona 2', subtitle: 'Memoria',
    color: COLORS.calm, mascot: 'calm',
    nodes: [
      { id: 'z2_lesson', kind: 'lesson',   side: 'center', label: 'Lección',       color: COLORS.calm  },
      { id: 'z2_ws1',    kind: 'exercise', side: 'left',   label: 'Word Span 4',   color: COLORS.calm,  exId: 'wordspan', level: 1 },
      { id: 'z2_ws1b',   kind: 'exercise', side: 'right',  label: 'Word Span 5',   color: COLORS.calm,  exId: 'wordspan', level: 2 },
      { id: 'z2_chest',  kind: 'chest',    side: 'center', label: 'Cofre',          color: '#EAB308' },
      { id: 'z2_ws2',    kind: 'exercise', side: 'left',   label: 'Word Span 6',   color: COLORS.calm,  exId: 'wordspan', level: 3 },
      { id: 'z2_ws3',    kind: 'exercise', side: 'right',  label: 'Word Span 7',   color: COLORS.calm,  exId: 'wordspan', level: 4 },
      { id: 'z2_loci',   kind: 'exercise', side: 'left',   label: 'Loci 5',        color: COLORS.loci,  exId: 'loci', level: 1 },
      { id: 'z2_loci2',  kind: 'exercise', side: 'right',  label: 'Loci 6',        color: COLORS.loci,  exId: 'loci', level: 2 },
      { id: 'z2_loci3',  kind: 'exercise', side: 'left',   label: 'Loci 7',        color: COLORS.loci,  exId: 'loci', level: 3 },
      { id: 'z2_boss',   kind: 'boss',     side: 'center', label: 'Jefe de Zona',  color: COLORS.boss,  exId: 'boss', level: 2 },
    ],
  },
  {
    title: 'Zona 3', subtitle: 'Enfoque Avanzado',
    color: COLORS.swift, mascot: 'swift',
    nodes: [
      { id: 'z3_lesson', kind: 'lesson',   side: 'center', label: 'Lección',        color: COLORS.swift },
      { id: 'z3_f1',     kind: 'exercise', side: 'left',   label: '400 WPM',        color: COLORS.swift, exId: 'reading', level: 4 },
      { id: 'z3_chest',  kind: 'chest',    side: 'center', label: 'Cofre',           color: '#EAB308' },
      { id: 'z3_focus',  kind: 'exercise', side: 'left',   label: 'Enfoque Visual', color: COLORS.focus, exId: 'focus_circle' },
      { id: 'z3_s6',     kind: 'exercise', side: 'right',  label: 'Schulte 6×6',    color: COLORS.focus, exId: 'schulte', level: 4 },
      { id: 'z3_f2',     kind: 'exercise', side: 'left',   label: '500 WPM',        color: COLORS.swift, exId: 'reading', level: 5 },
      { id: 'z3_comp3',  kind: 'exercise', side: 'right',  label: 'Comprensión',    color: COLORS.joy,   exId: 'comprehension', level: 3 },
      { id: 'z3_f3',     kind: 'exercise', side: 'left',   label: 'Lectura Veloz',  color: COLORS.swift, exId: 'reading', level: 5 },
      { id: 'z3_boss',   kind: 'boss',     side: 'center', label: 'Jefe de Zona',   color: COLORS.boss,  exId: 'boss', level: 3 },
    ],
  },
];

