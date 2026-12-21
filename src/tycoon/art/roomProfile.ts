import type { RoomType } from "../model";
export type CharacterFamily="office"|"logistics"|"cleanroom"|"research"|"utility"|"changing";
export type CharacterProfile={family:CharacterFamily;panel:string;base:string;frame:string;glass:string;windows:boolean};
const profiles:Record<CharacterFamily,CharacterProfile>={
  office:{family:"office",panel:"#F1E5D2",base:"#B89B7C",frame:"#6C6655",glass:"#A9C6C1",windows:true},
  logistics:{family:"logistics",panel:"#E3E1D2",base:"#89918A",frame:"#646D67",glass:"#A3B5AF",windows:false},
  cleanroom:{family:"cleanroom",panel:"#E4EDE9",base:"#8AA6A3",frame:"#537474",glass:"#9BBFBE",windows:true},
  research:{family:"research",panel:"#E6E9DB",base:"#9AAE99",frame:"#607B6B",glass:"#AAC7BE",windows:true},
  utility:{family:"utility",panel:"#DBDFD6",base:"#849391",frame:"#596E70",glass:"#9DADAE",windows:false},
  changing:{family:"changing",panel:"#E6E9DF",base:"#91A6A1",frame:"#5C7875",glass:"#9EBAB7",windows:false},
};
const families:Record<RoomType|"lounge",CharacterFamily>={
  hq:"office",regulatory:"office",lounge:"office",canteen:"office",classroom:"office",warehouse:"logistics",quarantine:"logistics",cold:"logistics",shipping:"logistics",pack:"logistics",
  pilot:"cleanroom",plant:"cleanroom",sterile:"cleanroom",qc:"research",stability:"research",discovery:"research",preclinical:"research",
  phase1:"research",phase23:"research",hr:"office",cafe:"office",wellness:"office",arcade:"office",workshop:"utility",power:"utility",water:"utility",gown:"changing"
};
export function roomCharacter(type:string):CharacterProfile|undefined{
  const family=Object.prototype.hasOwnProperty.call(families,type)?families[type as RoomType|"lounge"]:undefined;
  return family?profiles[family]:undefined;
}
