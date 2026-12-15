// Screen axes of the game's isometric view, expressed in world units.
const axis=Math.hypot(11,15);
export function playerBehindBoss(player,boss,shown=false){
 if(!boss||!(boss.hp>0))return false;
 const dx=player.x-boss.x,dz=player.z-boss.z;
 const across=(15*dx-11*dz)/axis;
 const front=(11*dx+15*dz)/axis;
 const margin=shown ? .14 : 0;
 return Math.abs(across)<(boss.radius??1.12)*.70+margin&&front<-.38+margin&&front>-3.55-margin;
}
