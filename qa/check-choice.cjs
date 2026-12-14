'use strict';

const assert = require('node:assert/strict');

// A selected section may use a moving fill, a solid button or an underline.
// Check the rendered selection as well as its accessible state.
module.exports = async function checkChoice(group, index, motion) {
  await group.waitFor();
  const state = await group.evaluate(async node => {
    await Promise.all(node.getAnimations({subtree:true}).filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(()=>{})));
    const buttons = [...node.querySelectorAll('button')].filter(b => b.getClientRects().length);
    const marker = getComputedStyle(node,'::before');
    return {
      name:node.className,
      direction:getComputedStyle(node).direction,
      thumb:marker.content !== 'none' && marker.display !== 'none' && parseFloat(marker.width)>0,
      offset:parseFloat(marker.translate), transition:marker.transitionProperty,
      rows:buttons.map(button=>{
        const b = getComputedStyle(button), line = getComputedStyle(button,'::after');
        return {selected:button.matches('[aria-selected=true],[aria-pressed=true]'),
          width:button.offsetWidth, height:button.offsetHeight, color:b.color,
          mark:[b.backgroundColor,b.boxShadow,b.borderBottomColor,b.fontWeight,line.content,line.backgroundColor,line.transform].join('|')};
      })
    };
  });
  const selected = state.rows[index];
  assert.equal(state.rows.filter(row=>row.selected).length,1,state.name);
  assert.ok(selected?.selected,state.name + ' selected index ' + index);
  assert.ok(state.rows.length>1 && state.rows.every(row=>row.width>=44 && row.height>=44),JSON.stringify(state));
  const distinct=state.rows.every(row=>row===selected || row.mark!==selected.mark || row.color!==selected.color);
  if(!distinct) {
    assert.ok(state.thumb,state.name + ' has no visible selection');
    assert.equal(state.offset,index ? index * (state.direction==='rtl'?-100:100) : 0);
    if(motion==='reduce')assert.equal(state.transition,'none');
  }
};
