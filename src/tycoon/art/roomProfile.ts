import type { RoomType } from "../model";
export type CharacterFamily="office"|"logistics"|"cleanroom"|"research"|"utility"|"changing";
export type CharacterProfile={family:CharacterFamily;panel:string;base:string;frame:string;glass:string;windows:boolean};
const profiles:Record<CharacterFamily,CharacterProfile>={
  office:{family:"office",panel:"#F7ECD9",base:"#B8865B",frame:"#5E4F3E",glass:"#86C9D2",windows:true},
  logistics:{family:"logistics",panel:"#EAE3D2",base:"#8C8574",frame:"#525C58",glass:"#8BB9BE",windows:false},
  cleanroom:{family:"cleanroom",panel:"#E4EDE9",base:"#5F9B96",frame:"#346266",glass:"#7CC4D1",windows:true},
  research:{family:"research",panel:"#EBF2E4",base:"#6E9C72",frame:"#3F6950",glass:"#85C9C5",windows:true},
  utility:{family:"utility",panel:"#DFE5E2",base:"#647E82",frame:"#3E555A",glass:"#82B1BC",windows:false},
  changing:{family:"changing",panel:"#E6F0EC",base:"#689E99",frame:"#3F6C6B",glass:"#82C2C7",windows:false},
};
const families:Record<RoomType|"lounge",CharacterFamily>={
  hq:"office",regulatory:"office",lounge:"office",canteen:"office",classroom:"office",warehouse:"logistics",quarantine:"logistics",cold:"logistics",shipping:"logistics",pack:"logistics",
  pilot:"cleanroom",plant:"cleanroom",sterile:"cleanroom",verification:"research",qc:"research",stability:"research",discovery:"research",proto:"research",devstudio:"research",preclinical:"research",
  phase1:"research",phase23:"research",hr:"office",cafe:"office",wellness:"office",arcade:"office",meeting:"office",automation:"utility",energycenter:"utility",workshop:"utility",power:"utility",water:"utility",gown:"changing"
};
export function roomCharacter(type:string):CharacterProfile|undefined{
  const family=Object.prototype.hasOwnProperty.call(families,type)?families[type as RoomType|"lounge"]:undefined;
  return family?profiles[family]:undefined;
}
