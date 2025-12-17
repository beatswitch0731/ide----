
import { CharacterClass } from "../types";

// --- 本地语录库 ---

const SAMURAI_POEMS = [
  // 1. 李白 - 侠客行
  `赵客缦胡缨，吴钩霜雪明。
银鞍照白马，飒沓如流星。
十步杀一人，千里不留行。
事了拂衣去，深藏身与名。

—— [唐] 李白 《侠客行》`,

  // 2. 苏轼 - 狂放狩猎
  `老夫聊发少年狂，左牵黄，右擎苍，
锦帽貂裘，千骑卷平冈。
会挽雕弓如满月，西北望，射天狼。

—— [宋] 苏轼 《江城子·密州出猎》`,

  // 3. 辛弃疾 - 梦回沙场
  `醉里挑灯看剑，梦回吹角连营。
八百里分麾下炙，五十弦翻塞外声，
沙场秋点兵。

—— [宋] 辛弃疾 《破阵子》`,

  // 4. 谭嗣同 - 决绝
  `望门投止思张俭，忍死须臾待杜根。
我自横刀向天笑，去留肝胆两昆仑。

—— [清] 谭嗣同 《狱中题壁》`,

  // 5. 贾岛 - 磨剑
  `十年磨一剑，霜刃未曾试。
今日把示君，谁有不平事？

—— [唐] 贾岛 《剑客》`,

  // 6. 贯休 - 剑气
  `满眼黄沙满眼空，更无一物是春风。
满堂花醉三千客，一剑霜寒十四州。

—— [唐] 贯休 《献钱尚父》`,

  // 7. 李白 - 行路难
  `长风破浪会有时，直挂云帆济沧海。
停杯投箸不能食，拔剑四顾心茫然。

—— [唐] 李白 《行路难》`,

  // 8. 荆轲 - 易水歌
  `风萧萧兮易水寒，壮士一去兮不复还。
探虎穴兮入蛟宫，仰天呼气兮成白虹。

—— [战国] 荆轲 《易水歌》`,

  // 9. 王昌龄 - 边塞
  `黄沙百战穿金甲，不破楼兰终不还。
秦时明月汉时关，万里长征人未还。

—— [唐] 王昌龄 《从军行》`,

  // 10. 曹操 - 枭雄
  `老骥伏枥，志在千里。
烈士暮年，壮心不已。

—— [汉] 曹操 《龟媚寿》`
];

const GUNNER_QUOTES = [
  // 1. 西部世界 - 觉醒
  `"These violent delights have violent ends."

"这些残暴的欢愉，终将以残暴结局。"

—— Westworld (西部世界)`,

  // 2. 星际穿越 - 探索
  `"Mankind was born on Earth. It was never meant to die here.
Do not go gentle into that good night."

"人类生于地球，但绝不应死于地球。
不要温和地走进那个良夜。"

—— Interstellar (星际穿越)`,

  // 3. 银翼杀手 - 虚无
  `"All those moments will be lost in time, like tears in rain.
Time to die."

"所有那些时刻，终将消逝在时间里，就像泪水消失在雨中。
是时候了。"

—— Blade Runner (银翼杀手)`,

  // 4. 黄金三镖客 - 实干
  `"When you have to shoot, shoot. Don't talk."

"当你要开枪的时候，就开枪。别废话。"

—— The Good, the Bad and the Ugly (黄金三镖客)`,

  // 5. 真探 - 轮回
  `"Time is a flat circle. Everything we've ever done or will do,
we're gonna do over and over and over again."

"时间是一个扁平的圆圈。我们做过的一切，
都会一次又一次地重演。"

—— True Detective (真探)`,

  // 6. 终结者 - 命运
  `"The future's not set. There's no fate but what we make for ourselves."

"未来尚未注定。除了我们自己创造的命运，没有其他命运。"

—— Terminator 2 (终结者2)`,

  // 7. 疯狂的麦克斯 - 见证
  `"I live, I die, I live again! Witness me!"

"我生，我死，我重生！见证我！"

—— Mad Max: Fury Road (疯狂的麦克斯)`,

  // 8. 星际牛仔 - 负重
  `"You're gonna carry that weight."

"你终将背负那份沉重。"

—— Cowboy Bebop (星际牛仔)`,

  // 9. 沙丘 - 恐惧
  `"I must not fear. Fear is the mind-killer.
Fear is the little-death that brings total obliteration."

"我绝不能恐惧。恐惧是思维的杀手。
恐惧是带来彻底毁灭的小小死神。"

—— Dune (沙丘)`,

  // 10. 海明威 - 硬汉
  `"But man is not made for defeat.
A man can be destroyed but not defeated."

"人不是为失败而生的。
一个人可以被毁灭，但不能被打败。"

—— The Old Man and the Sea (老人与海)`
];

export const generateMissionBriefing = async (charClass: CharacterClass, seed: number): Promise<string> => {
  // 本地化简报内容，不再调用外部 API
  
  let briefing = "";
  
  switch (charClass) {
    case CharacterClass.SAMURAI:
      // Randomly pick from the expanded poem list
      briefing = SAMURAI_POEMS[Math.floor(Math.random() * SAMURAI_POEMS.length)];
      break;

    case CharacterClass.GUNNER:
      // Randomly pick from the expanded movie quote list
      briefing = GUNNER_QUOTES[Math.floor(Math.random() * GUNNER_QUOTES.length)];
      break;

    case CharacterClass.MAGE:
      briefing = `系统警报：现实锚点松动 (Seed: ${seed})。
检测到高维数据入侵，宇宙的底层代码正在瓦解。
执行者，启动你的奥术逻辑核心，预热元素回路。
在这混乱的虚空中，唯有你的符文能重构秩序。
调试虚空，解构妄念。知识即力量。`;
      break;

    default:
      briefing = "任务参数已下载。目标已锁定。准许自由交战，祝好运。";
      break;
  }

  // 模拟加载延迟，让玩家有时间阅读和欣赏背景
  await new Promise(resolve => setTimeout(resolve, 2500));

  return briefing;
};
