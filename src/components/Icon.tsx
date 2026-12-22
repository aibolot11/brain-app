// Our own 12×12 pixel icons (used instead of emoji). Letters map to PAL colors, '.' is transparent.
import { memo } from 'react';
import { View } from 'react-native';
import { PixelSprite } from './PixelSprite';

export const PAL: Record<string, string> = {
  "k": "#1b1f3a",
  "w": "#ffffff",
  "W": "#e8f0ff",
  "s": "#9fb0ff",
  "y": "#ffcf3f",
  "Y": "#c98f00",
  "o": "#ff8a3d",
  "r": "#ff4d6d",
  "R": "#a3214a",
  "p": "#ff9ec0",
  "P": "#d9577f",
  "g": "#3ddc97",
  "G": "#1c7a50",
  "b": "#4dc3ff",
  "B": "#2a6fd6",
  "v": "#b48cff",
  "V": "#6b4bc9",
  "n": "#a86b3c",
  "N": "#6b4122",
  "c": "#c9d1ff",
  "d": "#5a63c4"
};

export const ICONS = {
  brain: ["............", "...pp.pp....", "..ppppppppp.", ".ppPpppPpppp", ".pppPppPpPpp", ".ppppppppPpp", ".pPpppPppppp", ".ppPppPpppp.", "..ppppppPpp.", "...ppp.ppp..", "......pp....", "......pp...."],
  bolt: ["......yyy...", ".....yyy....", "....yyy.....", "...yyy......", "..yyyyyyy...", "......yyy...", ".....yyy....", "....yyy.....", "...yyy......", "..yy........", "..y.........", "............"],
  puzzle: ["....gg......", "...gggg.....", ".ggggggggg..", ".ggggggggg..", ".gggggggggg.", ".ggggggggggg", ".ggggggggggg", ".gggggggggg.", ".ggggggggg..", ".gggGGgggg..", ".ggg..gggg..", "............"],
  target: ["...rrrrrr...", "..rrWWWWrr..", ".rrWrrrrWrr.", ".rWrrWWrrWr.", ".rWrWrrWrWr.", ".rWrWrrWrWr.", ".rWrrWWrrWr.", ".rrWrrrrWrr.", "..rrWWWWrr..", "...rrrrrr...", "............", "............"],
  grid: ["............", ".vvv.vvv.vvv", ".vvv.vvv.vvv", ".vvv.vvv.vvv", "............", ".vvv.yyy.vvv", ".vvv.yyy.vvv", ".vvv.yyy.vvv", "............", ".vvv.vvv.vvv", ".vvv.vvv.vvv", ".vvv.vvv.vvv"],
  plusminus: ["............", "...yy.......", "...yy.......", ".yyyyyy.....", ".yyyyyy.....", "...yy.......", "...yy.......", "............", "......bbbbbb", "......bbbbbb", "............", "............"],
  palette: ["...WWWWWW...", "..WWWWWWWW..", ".WWrrWWyyWW.", ".WWrrWWyyWWW", ".WWWWWWWWWWW", ".WbbWWWW..WW", ".WbbWWW...WW", ".WWWWWW..WW.", "..WWggWWWWW.", "...WggWWWW..", "....WWWW....", "............"],
  eye: ["............", "............", "....WWWW....", "..WWWbbWWW..", ".WWWbbbbWWW.", "WWWbbkkbbWWW", "WWWbbkkbbWWW", ".WWWbbbbWWW.", "..WWWbbWWW..", "....WWWW....", "............", "............"],
  cards: ["............", ".bbbbbb.....", ".bWWWWb.....", ".bWWWWb.....", ".bWWWWbvvvvv", ".bWWWWbvWWWv", ".bbbbbbvWWWv", "......vWWWWv", "......vWWWWv", "......vvvvvv", "............", "............"],
  scales: ["......y.....", ".....yyy....", ".yyyyyyyyyyy", ".y....y....y", "yyy...y...yy", "yyy...y..yyy", ".y....y..yyy", "......y.....", "......y.....", "....yyyyy...", "...yyyyyyy..", "............"],
  fire: [".....o......", ".....oo.....", "....ooo..o..", "...oooo.oo..", "..oooooooo..", "..oooyyoooo.", ".ooooyyyooo.", ".oooyyyyyoo.", ".ooyyyWyyoo.", "..ooyyWWyo..", "...oooooo...", "............"],
  gear: [".....ss.....", "..s.ssss.s..", ".ssssssssss.", "..ssssssss..", ".sssskksssss", "ssssk..kssss", "ssssk..ksss.", ".ssssskksss.", "..ssssssss..", ".ssssssssss.", "..s.ssss.s..", ".....ss....."],
  trophy: ["..yyyyyyyy..", "yyyyyyyyyyyy", "y.yyyyyyyy.y", "y.yyyWyyyy.y", ".yyyyWyyyyy.", "..yyyyyyyy..", "...yyyyyy...", ".....yy.....", ".....yy.....", "...YYYYYY...", "..YYYYYYYY..", "............"],
  star: [".....yy.....", ".....yy.....", "....yyyy....", "yyyyyyyyyyyy", ".yyyyyyyyyy.", "..yyyyyyyy..", "...yyyyyy...", "...yyyyyy...", "..yyyy.yyy..", "..yyy...yy..", ".yy......yy.", "............"],
  heart: ["............", ".rrr...rrr..", "rrWrr.rrrrr.", "rWrrrrrrrrr.", "rrrrrrrrrrr.", "rrrrrrrrrrr.", ".rrrrrrrrr..", "..rrrrrrr...", "...rrrrr....", "....rrr.....", ".....r......", "............"],
  heartEmpty: ["............", ".ddd...ddd..", "d...d.d...d.", "d....d....d.", "d.........d.", "d.........d.", ".d.......d..", "..d.....d...", "...d...d....", "....d.d.....", ".....d......", "............"],
  lock: ["....ssss....", "...s....s...", "...s....s...", "...s....s...", "..ssssssss..", "..ssssssss..", "..sssddsss..", "..sssddsss..", "..ssssssss..", "..ssssssss..", "............", "............"],
  flag: ["............", ".nrrrrrr....", ".nrrrrrrrr..", ".nrrrrrrrrr.", ".nrrrrrrrr..", ".nrrrrrr....", ".n..........", ".n..........", ".n..........", ".n..........", "nnn.........", "............"],
  gem: ["............", "...bbbbbb...", "..bWbbbbBb..", ".bWbbbbbbBb.", "bbbbbbbbbbbb", ".BbbbbbbbbB.", "..BbbbbbbB..", "...BbbbbB...", "....BbbB....", ".....BB.....", "............", "............"],
  compass: ["...WWWWWW...", "..WbbbbbbW..", ".WbbbrrbbbW.", "WbbbbrrbbbbW", "WbbbbrrbbbbW", "WbbbbWWbbbbW", "WbbbbssbbbbW", "WbbbbssbbbbW", ".WbbbssbbbW.", "..WbbbbbbW..", "...WWWWWW...", "............"],
  medal: [".bb......rr.", "..bb....rr..", "...bb..rr...", "....bbrr....", "....yyyy....", "...yyyyyy...", "..yyyWyyyy..", "..yyWyyyyy..", "..yyyyyyyy..", "...yyyyyy...", "....yyyy....", "............"],
  chart: ["............", "..........gg", "..........gg", ".......bb.gg", ".......bb.gg", "....vv.bb.gg", "....vv.bb.gg", ".yy.vv.bb.gg", ".yy.vv.bb.gg", ".yy.vv.bb.gg", "ssssssssssss", "............"],
  music: ["............", "....vvvvvvvv", "....vvvvvvvv", "....v......v", "....v......v", "....v......v", "....v......v", "..vvv....vvv", ".vvvv...vvvv", ".vvvv...vvvv", "..vv.....vv.", "............"],
  speaker: ["............", "....ss......", "...sss...b..", "..ssss.b..b.", "ssssss..b.b.", "ssssss..b.b.", "ssssss..b.b.", "ssssss..b.b.", "..ssss.b..b.", "...sss...b..", "....ss......", "............"],
  phone: ["...ssssss...", "...sbbbbs...", "b..sbbbbs..b", ".b.sbbbbs.b.", "b..sbbbbs..b", ".b.sbbbbs.b.", "b..sbbbbs..b", "...sbbbbs...", "...ssssss...", "...sssWss...", "...ssssss...", "............"],
  party: ["y....r....b.", "..b.....y...", "....r.......", ".y.....b..r.", "...yy.......", "..yyyy..g...", "..yyyyyy....", ".yyyyyyyy...", ".yyyyyyyyy..", "yyyyyyyyyyy.", "oooooooooooo", "............"],
  play: ["..W.........", "..WW........", "..WWW.......", "..WWWW......", "..WWWWW.....", "..WWWWWW....", "..WWWWW.....", "..WWWW......", "..WWW.......", "..WW........", "..W.........", "............"],
  check: ["............", "..........gg", ".........ggg", "........ggg.", ".......ggg..", "gg....ggg...", "ggg..ggg....", ".ggggggg....", "..ggggg.....", "...ggg......", "............", "............"],
  swords: ["W..........W", ".W........W.", "..W......W..", "...W....W...", "....W..W....", ".....WW.....", ".....WW.....", "....y..y....", "...y....y...", "..nn....nn..", ".nn......nn.", "............"],
  disc: ["............", "...WWWWWW...", "..WWWWWWWW..", ".WWssssssWW.", ".WWsWWWWsWW.", ".WWsWWWWsWW.", ".WWsWWWWsWW.", ".WWssssssWW.", "..WWWWWWWW..", "...ssssss...", "............", "............"],
  crown: ["............", "y....y....y.", "yy..yyy..yy.", "yyy.yyy.yyy.", "yyyyyyyyyyy.", "yyyyyyyyyyy.", "yyrryybbyyy.", "yyyyyyyyyyy.", "YYYYYYYYYYY.", "............", "............", "............"],
  apple: ["......G.....", ".....G......", "..rrrGrrr...", ".rrWrrrrrr..", ".rWrrrrrrr..", ".rrrrrrrrr..", ".rrrrrrrrr..", ".rrrrrrrrr..", "..rrrrrrr...", "...rr.rr....", "............", "............"],
  rocket: [".....WW.....", "....WWWW....", "....WbbW....", "....WbbW....", "....WWWW....", "....WWWW....", "...rWWWWr...", "..rrWWWWrr..", "..rr.oo.rr..", ".....yy.....", "....o..o....", "............"],
  ball: ["...WWWWWW...", "..WWkkWWWW..", ".WWkkkkWWWW.", ".WWWkkWWWkW.", ".WWWWWWWkkW.", ".WkWWWWWWkW.", ".kkWWkkWWWW.", ".WkWkkkkWWW.", "..WWWkkWWW..", "...WWWWWW...", "............", "............"],
  cactus: ["....gg......", "...gggg.....", "...gggg.....", ".g.gggg.....", ".g.gggg.g...", ".ggggggg.g..", "...ggggggg..", "...gggg.....", "...gggg.....", "..nnnnnn....", "..NnnnnN....", "............"],
  donut: ["...oooooo...", "..opppppPo..", ".oppyppppPo.", ".opppp.pppo.", ".opp....ppo.", ".opp....ppo.", ".oppp..pbpo.", ".oPpppppppo.", "..oPpppppo..", "...oooooo...", "............", "............"],
  mushroom: ["...rrrrrr...", "..rrWWrrrr..", ".rrrWWrrWWr.", "rrWrrrrrWWrr", "rWWWrrrrrrrr", "rrrrrrWWrrrr", "...WWWWWW...", "...WWkWkW...", "...WWWWWW...", "...WWWWWW...", "............", "............"],
  fish: ["............", "........b...", "..bbbb.bb...", ".bbbbbbbb...", "bWkbbbbbbb..", "bbbbbbbbbbb.", "bbbbbbbbbbb.", ".bbbbbbbb...", "..bbbb.bb...", "........b...", "............", "............"],
  key: ["............", "..yyy.......", ".yy.yy......", ".y...yyyyyyy", ".yy.yy..y.y.", "..yyy...y.y.", "............", "............", "............", "............", "............", "............"],
  bell: [".....yy.....", "....yyyy....", "...yyyyyy...", "..yyWyyyyy..", "..yWyyyyyy..", "..yyyyyyyy..", "..yyyyyyyy..", ".yyyyyyyyyy.", "yyyyyyyyyyyy", ".....oo.....", "............", "............"],
  house: [".....rr.....", "....rrrr....", "...rrrrrr...", "..rrrrrrrr..", ".rrrrrrrrrr.", "..WWWWWWWW..", "..WbbWWnnW..", "..WbbWWnnW..", "..WWWWWnnW..", "..WWWWWnnW..", "............", "............"],
  tree: [".....gg.....", "....gggg....", "...ggGggg...", "..gggggggg..", "...gggGgg...", "..ggggggggg.", ".gggGgggggg.", "gggggggggGgg", ".....nn.....", ".....nn.....", "....nnnn....", "............"],
  moon: ["....yyyy....", "...yyyy.....", "..yyyy......", ".yyyy.......", ".yyyy.......", ".yyyy.......", ".yyyy.......", ".yyyyy......", "..yyyyy.....", "...yyyyyy...", "....yyyy....", "............"],
  sun: ["y....y....y.", ".y...y...y..", "....yyy.....", "...yyyyy....", "yyyyyyyyyyy.", "...yyyyy....", "....yyy.....", ".y...y...y..", "y....y....y.", "............", "............", "............"],
  cherry: ["........G...", "......GGG...", ".....G..G...", "....G....G..", "...G.....G..", "..rrr...rrr.", ".rWrrr.rWrrr", ".rrrrr.rrrrr", ".rrrrr.rrrrr", "..rrr...rrr.", "............", "............"],
  snowflake: [".....b......", "...b.b.b....", "....bbb.....", ".b...b...b..", "..b..b..b...", "bbbbbwbbbbb.", "..b..b..b...", ".b...b...b..", "....bbb.....", "...b.b.b....", ".....b......", "............"],
  gift: ["...r...r....", "....r.r.....", ".rrrrrrrrrr.", ".rrrrRrrrrr.", ".yyyyyyyyyy.", "..rrrRrrrr..", "..rrrRrrrr..", "..yyyyyyyy..", "..rrrRrrrr..", "..rrrRrrrr..", "..rrrRrrrr..", "............"],
  flash: ["............", ".yyy.vvv.vvv", ".yyy.vvv.vvv", ".yyy.vvv.vvv", "............", ".vvv.yyy.yyy", ".vvv.yyy.yyy", ".vvv.yyy.yyy", "............", ".yyy.vvv.vvv", ".yyy.vvv.vvv", ".yyy.vvv.vvv"],
  arrows: ["............", "...bb.......", "..bb........", ".bbbbbbbbb..", "..bb........", "...bb..yy...", "........yy..", "..yyyyyyyyy.", "........yy..", ".......yy...", "............", "............"],
  numbers: ["............", "..y..bbb....", ".yy....b....", "..y..bbb....", "..y..b......", ".yyy.bbb....", "............", ".rrr..g.g...", "...r..g.g...", ".rrr..ggg...", "...r....g...", ".rrr....g..."],
  sum: ["............", ".ooooooooo..", ".ooo....oo..", "..ooo.......", "...ooo......", "....ooo.....", "...ooo......", "..ooo.......", ".ooo....oo..", ".ooooooooo..", "............", "............"],
  ghost: ["...vvvvvv...", "..vvvvvvvv..", ".vvvvvvvvvv.", ".vvWkvvWkvv.", ".vvWkvvWkvv.", ".vvvvvvvvvv.", ".vvvvvvvvvv.", ".vvvvvvvvvv.", ".vvvvvvvvvv.", ".v.vv.vv.vv.", "............", "............"],
} as const;

export type IconName = keyof typeof ICONS;

/** Objects for the «Пары» game */
export const OBJECTS: IconName[] = ['apple', 'rocket', 'ball', 'cactus', 'donut', 'mushroom', 'fish', 'key', 'bell', 'house', 'tree', 'moon', 'sun', 'cherry', 'ghost', 'gem'];

function IconBase({ name, size = 24, mirror, outline = true }: { name: IconName; size?: number; mirror?: boolean; outline?: boolean }) {
  return (
    <View style={mirror ? { transform: [{ scaleX: -1 }] } : undefined}>
      <PixelSprite rows={ICONS[name] as unknown as string[]} palette={PAL} size={size} outline={outline ? '#0b0c18' : undefined} />
    </View>
  );
}
export const Icon = memo(IconBase);
