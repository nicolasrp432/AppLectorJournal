import type { DictationPhase } from './dictation';
export function supportsLocalVoice(): boolean;
export function localVoice(update: (phase: DictationPhase, text: string, notice: string) => void):
  {start():Promise<void>; stop():void; cancel():void};
export function prepareVoice(): Promise<Record<string, Blob>>;
export function scheduleVoice(): void;
export function hasVoiceDraft(owner:string,field:string):boolean;
export function classroomDraft(owner:string,request:unknown):unknown;
export function usedVoice(): boolean;
type VoiceUpdate = (phase: DictationPhase, text: string, notice?: string) => void;
export function openVoiceSheet(options: {
  owner: string;
  field: string;
  browser?: (update: VoiceUpdate) => {start():void; stop():void; cancel():void};
  excess: (text: string) => number;
  accept: (text: string) => boolean;
  onClose: () => void;
}): { close():void } | null;
