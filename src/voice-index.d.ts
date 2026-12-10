declare module 'virtual:voice-index' {
  type VoiceRange = {start:number; end:number};
  const index: Record<string, { starts: number[]; stops: number[]; peaks: VoiceRange[]; ends: VoiceRange[];
    headTouch: VoiceRange[]; aftershockBreath: VoiceRange[] }>;
  export default index;
}
