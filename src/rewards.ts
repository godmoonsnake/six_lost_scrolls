import hub from "../content/hub.json";

export const tricks = ["Pillar song", "Water rings", "Boat song", "Firefly dance", "Puppet bow", "Dawn spiral"];
// These labels are also the permanent captions on the six stamp pages.
const pages: Record<string, string>[] = [
  {bazaar:"Chotu’s key", patrol:"Lantern watch", pillars:"Singing pillars", escape:"Corridor run", warden:"Guardian’s verse", wheels:"Stone Chariot", echo:"Echo Strike"},
  {1:"Buried gate",2:"Upper tank",3:"East tank",4:"Great tank",5:"Seal chamber",6:"Citadel",7:"Lower market",8:"South gate",10:"Water Walker",12:"Rising cistern"},
  {1:"Kalari lessons",2:"Sparring",3:"Pearl dive",4:"Snake boat race",5:"Captain I",6:"Captain II",7:"Captain III",9:"Kalari Arts"},
  {1:"First roots",2:"Thorn garden",3:"Ravine",4:"Waterfall climb",6:"Living bridge",8:"Root Call"},
  {1:"First scene",2:"Second scene",3:"Final scene",5:"First descent",6:"True path",8:"Silent steps",9:"Lantern shadows",11:"The lieutenant",13:"Puppet Strings"},
  {1:"First light",2:"Turning light",3:"Wheel of dawn",5:"First pose",6:"Temple dance",7:"Sky chase",9:"Storm I",10:"Storm II",11:"Roof run",12:"Last leap",14:"Sunbeam",19:"Nalanda I",20:"Nalanda II",21:"Final binding"}
];
const lines = [
  ["Chotu has a good ear, just like you.", "You found the quiet between the bells.", "Now the stones sing back."],
  ["You found a way through.", "Every drop has its place.", "You read the city well."],
  ["Steady feet, steady heart.", "You kept your balance.", "We move as one crew."],
  ["The roots will hold.", "You gave the bridge time to grow.", "The path lives on."],
  ["You followed the thread.", "Every step tells a story.", "You saw past the shadows."],
  ["You found the light.", "Remember what we protect.", "The scrolls belong to everyone."]
];
export const pagesByRegion = pages.map((page, region) =>
  Object.entries(page).map(([key,label],i)=>({
    id:region+"/"+key, label, region,
    keeper:hub.houses[region].lobby.keeper,
    line:lines[region][i%3]
  })));
const entries = new Map(pagesByRegion.flat().map(s=>[s.id,s]));
// Optional discovery, separate from the 54 campaign challenges.
entries.set("5/wing",{id:"5/wing",region:5,label:"Sky Library",keeper:hub.houses[5].lobby.keeper,line:"The dome shines again."});
export function restoreStamps(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter(id=>typeof id==="string" && entries.has(id)))] : [];
}
export function campaignReward(stamps: string[], region:number, challenge:string|number) {
  const stamp=entries.get(region+"/"+challenge);
  if(!stamp || stamps.includes(stamp.id))return;
  return {stamp, stamps:[...stamps,stamp.id]};
}
export function stampPage(region:number, stamps:string[]){
  const all=pagesByRegion[region], earned=all.filter(x=>stamps.includes(x.id));
  return '<div class="stamp-page"><strong>Ink stamps · '+earned.length+' / '+all.length+'</strong><br>'+
    earned.map(x=>'<span>✦ '+x.label+'</span>').join(" ")+(region===5&&stamps.includes("5/wing")?" <span>✦ Sky Library</span>":"")+'</div>';
}

let notice:HTMLElement|undefined;
let timer:number|undefined;
export function dismissStamp(){
  clearTimeout(timer);
  notice?.remove();
  notice=undefined;
}
export function showStamp(s: typeof pagesByRegion[number][number],quiet:boolean) {
  dismissStamp();
  const n=notice=document.createElement("aside");
  n.setAttribute("role","status");
  n.className="ink-reward";
  n.innerHTML='<b>'+hub.houses[s.region].icon+'</b><div><strong>'+s.label+' · Stamped</strong><br>'+s.keeper+' · '+s.line+'</div>';
  document.getElementById("ui")!.parentElement!.appendChild(n);
  if (!quiet) n.animate([{opacity:0,transform:"translateY(-8px) scale(1.09)"},{opacity:1,transform:"translateY(1px) scale(.98)"},{transform:"none"}],{duration:320});
  timer=window.setTimeout(dismissStamp,3100);
}
