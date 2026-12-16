import type {QualityTier} from "./renderBudget";
export type StaffDetail="close"|"medium"|"distant";
/** CSS screen pixels per world unit. Hysteresis prevents churn during pinch zoom.
 * Close views keep original detail irrespective of device category. */
export function staffDetail(pixelsPerUnit:number,previous:StaffDetail,tier:QualityTier):StaffDetail{
 const p=Number.isFinite(pixelsPerUnit)?Math.max(0,pixelsPerUnit):0;
 const scale=tier==="low"?1.2:tier==="high"?.9:1;
 if(previous==="close"&&p>=38*scale)return "close";
 if(p>=48*scale)return "close";
 if(previous==="distant"&&p<25*scale)return "distant";
 if(p<18*scale)return "distant";
 return "medium";
}
