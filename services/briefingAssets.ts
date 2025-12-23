
import { CharacterClass } from "../types";

/**
 * 获取任务简报的背景图片路径
 * 图片应放置在 public/background/ 目录下
 */
export const getBriefingBackground = (charClass: CharacterClass): string => {
    // 统一使用1.jpg作为任务简报背景
    return "/background/1_upscayl_2x_upscayl-standard-4x.png";
};
