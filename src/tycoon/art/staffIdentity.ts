/** Fictional character art only. Independent of role, skills, simulation RNG and attire.
 * Known generated names guide presentation; ambiguous names use a seeded neutral/mixed style.
 * Skin and hair are independent palettes, not labels for ethnicity or real gender identity. */
export const SKIN_PALETTE=["#F0CBAC","#E5B495","#D8A078","#C48860","#AD7550","#925E42","#74462F","#593626"] as const;
export const HAIR_PALETTE=["#302720","#503528","#765039","#A86836","#D5AE65","#B8B8AD","#473B39","#292D35"] as const;
export const HAIR_STYLES=["crop","sweep","quiff","curls","bob","bun","ponytail","shaved"] as const;
export const BODY_STYLES=["slim","average","broad"] as const;
export const FACE_STYLES=["round","oval","square","heart"] as const;
const feminine=new Set(["Giulia","Lea","Chiara","Sara","Marta","Elena"]);
const masculine=new Set(["Marco","Davide","Luca","Pietro"]);
function pick(id:string,key:string,count:number){
 let h=2166136261;const s=id+":"+key;
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
 return (h>>>0)%count;
}
export function staffIdentity(id:string,name=""){
 const first=name.trim().split(/\s+/)[0]??"";
 const presentation=feminine.has(first)?"feminine":masculine.has(first)?"masculine":"mixed";
 const choices=presentation==="feminine"?[4,5,6,3,1,0,4,5]:presentation==="masculine"?[0,1,2,3,7,5,1,2]:[0,1,2,3,4,5,6,7];
 return {presentation,skin:SKIN_PALETTE[pick(id,"skin",SKIN_PALETTE.length)]!,hairColor:HAIR_PALETTE[pick(id,"color",HAIR_PALETTE.length)]!,hair:HAIR_STYLES[choices[pick(id,"style",choices.length)]!]!,body:BODY_STYLES[pick(id,"body",BODY_STYLES.length)]!,face:FACE_STYLES[pick(id,"face",FACE_STYLES.length)]!,glasses:pick(id,"glasses",4)===0,beard:presentation!=="feminine"&&pick(id,"beard",4)===0,wardrobe:pick(id,"wardrobe",4)};
}
