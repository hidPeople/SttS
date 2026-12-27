export class IdleDraw {
  next<T extends {text:string}>(options:T[], random?:()=>number):T;
}
