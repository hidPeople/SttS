declare module 'virtual:voice-index' {
  type VoiceRange = {start:number; end:number};
  const index: Record<string, { duration: number; starts: number[]; stops: number[]; peaks: import('./models/peakTiming').PeakCut[]; ends: VoiceRange[];
    titleSigil: VoiceRange[]; headTouch: VoiceRange[]; aftershockBreath: VoiceRange[]; hpDamage: VoiceRange[]; gaggedRelease: VoiceRange[] }>;
  export default index;
}
declare module 'virtual:voice-media' {
  const tracks: Record<string, {directory:string; duration:number}>;
  export const pieceMs: number, leadMs: number;
  export default tracks;
}
