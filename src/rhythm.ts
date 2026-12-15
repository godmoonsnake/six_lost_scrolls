// Times in seconds. A positive offset means the player heard a late beat.
export function tapOffset(values: number[]) {
  const sorted = values.filter(Number.isFinite).sort((a,b)=>a-b);
  if (sorted.length<4) return 0;
  const mid = Math.floor(sorted.length/2);
  return Math.max(-0.16,Math.min(0.16,(sorted[mid]+sorted[sorted.length-1-mid])/2));
}

export function boatBeats(seconds:number, pace:number) {
  const t=Math.max(0,seconds)/pace;
  // The existing count advances 0.32 beats after each stroke.
  const change=32.32;
  return Math.min(change,t/0.59) + Math.max(0,t-change*0.59)/0.49;
}

export class RhythmClock {
  private origin=0;
  private pausedAt:number|null=null;
  constructor(private read:()=>number){}
  reset(){
    this.origin=this.read();
    this.pausedAt=null;
  }
  pause(){this.pausedAt??=this.read();}
  resume(){
    if(this.pausedAt!==null)this.origin+=this.read()-this.pausedAt;
    this.pausedAt=null;
  }
  get elapsed(){return Math.max(0,(this.pausedAt??this.read())-this.origin);}
}
