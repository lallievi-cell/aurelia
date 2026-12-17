import type {StaffAttire} from "./staffAttire";
import type {staffIdentity} from "./staffIdentity";
type Identity=ReturnType<typeof staffIdentity>;
/** Horizontal art exaggeration only. Preserve vertical proportions and all
 * work, seat and gait joint lengths. Distinguish cast by mass, not just color. */
export function staffSilhouette(identity:Identity,attire:StaffAttire){
 const body=identity.body,controlled=attire==="gmp";
 return {headX:controlled?1.06:1.10,headZ:controlled?1.04:1.06,
 torso:body==="broad"?1.055:body==="slim"?.965:1,
 shoulder:body==="broad"?1.075:body==="slim"?.94:1,
 sleeve:body==="broad"?1.07:body==="slim"?.95:1,
 hairMass:identity.hair==="bob"||identity.hair==="curls"?1.035:1};
}
