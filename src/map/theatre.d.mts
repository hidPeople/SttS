export function theatre(canvas:HTMLCanvasElement,images:{walker:string;atlas:string},getRun:()=>object,config:object,cues:object,display:object,fast:()=>boolean):{
  show(preserve?:boolean):void;
  focus(id:string|null):void;
  survey:{active:boolean;close():void;pan(x:number):void;offset:number};
  target(x:number,y:number):string|undefined;
  walk(id:string,events?:{trap:import('../data/map').MapTrap;tile:boolean;apply:(shake:(value:number)=>void)=>Promise<void>}[]):Promise<void>;
  background():Promise<HTMLImageElement>;
  destroy():void;
};
