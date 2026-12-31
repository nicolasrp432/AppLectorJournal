import type { DictationPhase } from './dictation';
export function supportsLocalVoice(): boolean;
export function localVoice(update: (phase: DictationPhase, text: string, notice: string) => void):
  {start():Promise<void>; stop():void; cancel():void};
