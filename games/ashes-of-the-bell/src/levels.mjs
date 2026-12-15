// The deck is drawn without replacement. Every new room offers one item per role.
export const gear = {
  edge:  { title:'熾火の刃', desc:'通常攻撃のダメージが30%増える。' },
  ember: { title:'輪舞の聖印', desc:'通常攻撃の3段目が全周斬りになり、威力が18増える。' },
  echo:  { title:'共鳴の舌', desc:'鐘のスキルのダメージが80%増える。' },
  coat:  { title:'鐘鋳の外套', desc:'受けるダメージを25%軽減する。' },
  heart: { title:'不滅の心臓', desc:'最大HPが55増え、その分のHPも回復する。' },
  leech: { title:'祈血の指輪', desc:'通常攻撃の3段目を当てるたび、HPが3回復する。' },
  wind:  { title:'風切りの靴', desc:'移動速度が12%上がり、回避の待ち時間が約30%短くなる。' },
  flame: { title:'火花の拍車', desc:'回避の着地点に炎を放ち、周囲に35ダメージを与える。' },
  nova:  { title:'青玻璃の鈴', desc:'スキルの待ち時間が35%短くなり、消費が40から30になる。' },
};

export const roles = {
  offense: ['edge', 'ember', 'echo'],
  defense: ['coat', 'heart', 'leech'],
  utility: ['wind', 'flame', 'nova'],
};

export const enemies = {
  wretch: { hp:128, radius:.45, speed:2.48, reach:1.64, rest:52, damage:10 },
  brute:  { hp:295, radius:.76, speed:1.66, reach:2.56, rest:82, damage:19 },
  seer:   { hp:134, radius:.50, speed:1.84, reach:9.2, rest:80, damage:13 },
  boss:   { hp:3450, radius:1.12, speed:2.26, reach:3.3, rest:65, damage:20 },
};

export const rooms = [
  { name:'灰の回廊', waves:[
    ['wretch','wretch'],
    ['wretch','wretch','brute'],
    ['wretch','brute','seer'],
  ] },
  { name:'祈りの納骨堂', waves:[
    ['brute','seer','wretch'],
    ['seer','seer','wretch','wretch'],
    ['brute','brute','wretch','wretch'],
    ['brute','seer','seer','wretch'],
  ], alternate:[
    ['seer','wretch','wretch','wretch'],
    ['brute','seer','wretch','wretch'],
    ['brute','brute','seer'],
    ['brute','brute','seer','wretch'],
  ] },
  { name:'残響の内陣', waves:[
    ['seer','wretch','wretch','wretch'],
    ['brute','seer','seer','wretch'],
    ['brute','brute','seer','wretch'],
    ['brute','brute','seer','seer','wretch'],
  ], alternate:[
    ['brute','wretch','wretch','seer'],
    ['seer','seer','wretch','wretch','wretch'],
    ['brute','wretch','seer','seer'],
    ['brute','brute','brute','seer','wretch'],
  ] },
  { name:'最後の鐘楼', waves:[['boss']] },
];
