// 《红叶找春天》: four seasons, one leaf. Each chapter is a small script over the tools in `s` (see main.js):
//   say(text)   show a line and give it time to be read      near(x, z)  wait until the traveller gets there
//   wait(sec)   a pause                                       goal(x, z)  where the reader should be heading (tests, helper)
// World units: one tile is 2 x 2, north (up the screen) is -z.

export const SEED = 5;
/** The stage set: tiles placed by hand on top of the seed's map, 'cx,cz': 'tile' or 'tile:rotation'. */
export const TILES = {
  // autumn: the village street
  '1,5': 'village_b', '1,4': 'village_green', '1,3': 'village',
  // night: three lamps, a bridge, two houses with a light on
  '6,-2': 'lantern_post', '6,-5': 'lantern_post', '5,-5': 'house:3', '7,-4': 'house:1',
  // spring: a clearing with the orchard behind it
  '4,39': 'meadow_flowers', '4,38': 'meadow_flowers', '4,37': 'meadow_flowers', '4,36': 'blossom_orchard',
  '3,36': 'blossom_orchard', '5,36': 'blossom_orchard', '3,37': 'blossom_orchard', '5,37': 'blossom_orchard',
};

export const CHAPTERS = [
  {
    id: 'autumn', biome: 'heartland', night: false, start: [2, 12.4],
    async play(s) {
      const stops = [[2.0, 10.9], [1.9, 8.3], [1.9, 4.3]];
      s.leaf.place(2.0, 11.4).card.show();
      await s.say('秋天，一片红叶离开了大树。');
      s.leaf.to(...stops[0]);
      s.line('它想去找春天。点一点，追上它！');
      await s.near(...stops[0]);
      s.line('呼——风又吹起来了。');
      await s.leaf.to(...stops[1]);
      await s.near(...stops[1]);
      s.line('红叶飞过窗前，飞过屋顶。');
      await s.leaf.to(...stops[2], { arc: 1.5, dur: 2.2 });
      await s.near(...stops[2]);
      s.line('飞呀，飞呀，天黑了。');
      await s.away();
    },
  },
  {
    id: 'night', biome: 'heartland', night: true, start: [12.2, -1.8],
    async play(s) {
      await s.say('夜里太黑，红叶找不到路。');
      s.line('帮它把路灯点亮吧。');
      const lines = ['亮了一盏！', '又亮了一盏！', '小路亮起来啦！'];
      for (let i = 0; i < 3; i++) {
        const lamp = await s.lamp();
        s.star.at(lamp.x, lamp.z); s.star.group.position.y = 0.86; s.star.show();
        s.goal(lamp.x, lamp.z);
        await s.until(() => s.lit() > i);
        s.star.show(false);
        s.line(lines[i]);
        await s.wait(0.9);
      }
      const p = s.me();
      s.leaf.place(p.x + 0.2, p.z - 3.4); s.leaf.card.show();
      s.leaf.to(p.x + 0.15, p.z - 0.95, { dur: 2.4 });
      await s.say('红叶看见光，飞回来了。');
      await s.near(s.leaf.at.x, s.leaf.at.z);
      s.line('谢谢你的灯。我们再往前走！');
      await s.away();
    },
  },
  {
    id: 'snow', biome: 'snow', night: false, start: [80, 13.4],
    async play(s) {
      const spots = [[79.2, 11.6], [80.9, 9.3], [79.3, 7.3]];
      const bushes = spots.map(([x, z], i) => s.card(i % 2 ? 'snowbush_1' : 'snowbush_0', i % 2 ? 0.46 : 0.56, { x, z }).show());
      const who = [
        ['hare', 0.6, '雪里住着一只小白兔。'],
        ['snowman_0', 0.78, '雪里站着一个胖雪人。'],
        ['reindeer', 0.95, '啊，在小鹿的角上！'],
      ].map(([n, h, text]) => ({ card: s.card(n, h), text }));
      await s.say('下雪了。红叶躲到哪儿去了？');
      s.line('走到雪丛旁边，找一找。');
      const left = [0, 1, 2];
      for (let found = 0; found < 3; found++) {
        // whichever bush the reader walks to first: what it hides comes in story order
        const i = await s.first(left.map((k) => spots[k]), 0.85).then((k) => left.splice(k, 1)[0]);
        const [x, z] = spots[i];
        bushes[i].show(false);
        await s.wait(0.25);
        // it pops up beside the reader, never behind that big hat
        const cx = x + (s.me().x > x ? -0.42 : 0.42); const cz = z - 0.1;
        who[found].card.at(cx, cz).show(); s.sound('scrap');
        s.line(who[found].text);
        if (found === 2) { s.leaf.hover = 0.98; s.leaf.place(cx + 0.2, cz + 0.05); s.leaf.card.show(); }
        await s.wait(found === 2 ? 2.6 : 1.4);
      }
      s.line('谢谢你，小鹿。');
      await s.away();
      s.leaf.hover = 0.34;
    },
  },
  {
    id: 'spring', biome: 'blossom', night: false, start: [8, 78.8],
    async play(s) {
      const bed = [8.2, 74.9];
      s.leaf.place(8, 77.9).card.show();
      await s.say('雪化了，花开了。');
      s.leaf.to(7.6, 76.9);
      s.line('红叶说：这就是春天！');
      await s.near(7.6, 76.9);
      s.leaf.to(...bed);
      await s.near(...bed, 0.95);
      s.line('它轻轻躺下，睡着了。');
      s.leaf.hover = 0.02;
      await s.leaf.to(...bed, { dur: 1.6, arc: 0.3 });
      await s.wait(0.7);
      s.leaf.card.show(false);
      await s.wait(0.6);
      const a = s.card('trees_a_5', 2.6, { x: bed[0], z: bed[1] - 0.45, spring: 46, damp: 6.5, shade: false });
      a.show(); s.sound('stamp');
      s.camera({ distance: 16.5, pitchDeg: 35, screenUp: 1.5 }, 3.2);
      await s.wait(0.9);
      await s.say('长成了一棵大树。', 3.4);
      await s.say('等到秋天，又会有一片红叶，去找春天。', 4.2);
      s.line('讲完啦。点一下，再听一遍。');
      await s.tap();
      s.leaf.hover = 0.34;
    },
  },
];
