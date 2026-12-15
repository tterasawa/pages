// Eleven movement samples at 60 Hz. Local +Z is the actor's gaze, so positive
// pitch takes the crest forward even after the outer node yaws. The last four
// samples release the compressed landing, not a second movement or input lock.
const pitch = [10,31,64,102,141,182,224,267,308,343,360,368,365,362,361];
const fold  = [.47,.714,.94,1,1,1,1,.95,.871,.711,.54,.379,.206,.096,.025];
const lift  = [.644,.631,.653,.674,.697,.805,.817,.715,.742,.637,.587,.652,.735,.771,.789];
const radians = Math.PI/180;

// Each actor owns its transforms, while geometry/material counts stay constant.
export function createForwardRoll(body, mantle, arms, boots) {
  const scaled=[body,mantle,...arms,...boots];
  let active=false;
  return function forwardRoll(state,reduced,dead,attack) {
    const duration=state.dodgeDuration||11;
    const moving=state.dodgeTicks>0;
    const age=moving ? duration-1-state.dodgeTicks : state.dodgeMax-state.dodgeCd;
    const rolling=moving || age===duration-1 || (age>=duration && age<duration+4 && !attack);
    if(dead || !rolling) {
      if(active) {
        for(const part of scaled)part.scale.set(1,1,1);
        active=false;
      }
      return;
    }
    active=true;
    const i=Math.max(0,Math.min(14, moving ? Math.round(age*10/(duration-1)) : 10+age-(duration-1)));
    const tuck=reduced ? .21 : fold[i];
    const impact=reduced?0:i===10?1:i===11?.52:0;
    body.rotation.set(reduced?.144:pitch[i]*radians,0,reduced?0:-.077*tuck);
    body.scale.set(1+.082*tuck+.027*impact,1-.273*tuck-.061*impact,1-.052*tuck);
    body.position.y=reduced?.743:lift[i];

    // Fold both legs into the turn, brace the shield and carry the long blade
    // nearly parallel to the roll axis rather than sweeping it through the floor.
    for(let j=0;j<2;j++) {
      const d=j*2-1;
      boots[j].rotation.x=(-1.13+d*.126)*tuck;
      boots[j].scale.y=1-.227*tuck;
      arms[j].scale.set(1,1-.149*tuck,1-.21*tuck);
    }
    arms[0].rotation.set(.461*tuck,.181*tuck,-.124);
    const brace=reduced?.148:Math.min(1,tuck*1.877);
    arms[1].rotation.set(0,.974*brace,.102-.396*brace);
    mantle.scale.set(1-.13*tuck,1-.19*tuck,1-.216*tuck);
    mantle.rotation.x=-.065+.156*tuck-(i>=10&&!reduced?.214*(15-i)/5:0);
    mantle.rotation.z=reduced?0:.109*tuck;
  };
}

