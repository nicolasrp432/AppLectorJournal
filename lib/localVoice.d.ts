import type { DictationPhase } from './dictation';
export function supportsLocalVoice(): boolean;
export function localVoice(update: (phase: DictationPhase, text: string, notice: string) => void):
  {start():Promise<void>; stop():void; cancel():void};
export function prepareVoice(): Promise<Record<string, Blob>>;
export function scheduleVoice(): void;
export function usedVoice(): boolean;
