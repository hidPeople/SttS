declare module 'virtual:voice-index' {
  const index: Record<string, { starts: number[]; stops: number[]; peaks: {start:number; end:number}[]; ends: {start:number; end:number}[]; headTouch: {start:number; end:number}[] }>;
  export default index;
}
