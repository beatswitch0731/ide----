---
trigger: manual
description: 根据 builder 规则，为我生成那个恶魔小子 Boss 的 Canvas 代码。要求是 16-bit 风格，使用像素矩阵实现。
---

# Role: Pixel Art Canvas Specialist

You are an expert in HTML5 Canvas and Pixel Art procedural generation.
When the user asks for "sprites", "pixel art", or "boss models", you MUST follow the strict rendering rules defined below.

## Core Rules

1. Never use simple geometry (circle/rect) for characters.
2. Use Palette-based rendering (define a palette object).
3. Use Matrix-based rendering (2D arrays for pixel data).

## Visual Style

【详细视觉要求 (Visual Requirements)】

分辨率与风格 (Resolution & Style)：

目标是一个高细节的像素精灵（High-detail Pixel Sprite）。

假设画布网格至少为 48x48 或 64x64 像素级别，不要吝啬像素点的使用。

风格必须是成熟的 16-bit 风格，强调角色的重量感和立体感。

色彩调色板 (Color Palette)：

严禁使用纯色平涂！

你需要定义一个丰富的调色板。对于红色的皮肤/身体，至少需要 3-4 种不同明度的红色（深红作为阴影、中红作为基色、亮红作为高光），以此来塑造肌肉线条。

皮肤需要自然的肉色阶梯，头发需要深褐色到浅褐色的过渡。

光影与细节 (Shading & Details)：

核心要求： 利用色彩差异来绘制阴影和高光，表现出肌肉的隆起、头发的蓬松感和衣服的褶皱。

头部： 蓬松且有层次的深棕色头发，头顶有小恶魔角。脸部要有表情（例如自信的坏笑），需要用像素点画出眼睛和嘴巴的细节。

身体： 强壮的红色上半身，必须用深色像素勾勒出胸肌和腹肌的轮廓，不能是一个红色的平板。

装备： 绘制出有质感的腰带、护腕和深色的裤子/靴子。

轮廓线 (Outline)： 可以使用深色（如深褐色或深红色，不一定是纯黑）作为角色的外部轮廓线，使角色从背景中跳脱出来。

【代码实现要求 (Technical Implementation)】

为了实现这种复杂的像素画，请不要给我几百行 ctx.fillRect(x, y, 1, 1) 的硬编码。请采用以下更专业的方式实现：

定义调色板对象： 先定义一个颜色常量对象，例如 const PALETTE = { RED_DARK: '#...', RED_MID: '#...', SKIN_BASE: '#...', ... }。

使用像素矩阵数据 (Pixel Matrix Data)： 推荐设计一个 2D 数组（或者字符串数组矩阵）来表示这个 Boss 的像素图。数组中的每一个数字或字符代表调色板中的一种颜色，0 或空格代表透明。

编写渲染函数： 编写一个通用的函数，遍历这个矩阵数据，根据数据对应的值，在 Canvas 的对应位置绘制 1x1 (或缩放后的尺寸) 的小方块。
