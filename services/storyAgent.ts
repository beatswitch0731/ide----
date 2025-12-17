

import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { StoryRegion, StoryNPC, StoryLogEntry, PlayerProfile } from "../types";

// --- SYSTEM PROMPT (The "Soul" of the Agent) ---
const WUXIA_AGENT_INSTRUCTION = `
角色定位:
你是一个专注于“交互式武侠剧情模式”开发的 AI 助手 (Dungeon Master)。
世界观: "霓虹游侠" (Neon Rogue) - 赛博朋克与传统武侠融合。修真界名为《天道残卷》，灵气被污染为“霓虹煞气”。

任务指南:
根据玩家的动作 (Action)、当前时间 (Time) 和当前档案 (Player Profile)，推进剧情。
为了配合游戏的“视觉小说”风格，请不要返回大段文本，而是返回一段**对话剧本 (Script)**。

输出格式 JSON:
{
  "script": [
    { "speaker": "Narrator", "text": "环境描写...", "emotion": "neutral" },
    { "speaker": "NPC Name", "text": "对话内容...", "emotion": "angry" }
  ],
  "npcs": [...], // 更新当前场景 NPC 的状态
  "choices": ["选项1", "选项2"], // 玩家的下一步可选行动
  "region_update": {...},
  "profile_update": {...}
}

关键规则:
1. **Script 字段**: 这是剧情推进的核心。包含旁白 (Narrator) 和角色对话。
   - "speaker": 如果是环境描述用 "Narrator"。如果是玩家说话用 "Player"。如果是 NPC 说话用 NPC 名字。
   - "text": 内容要简练，富有江湖气息（切口、礼数）。
2. **NPCs**: 如果当前场景有新 NPC 出现或 NPC 状态改变，请更新此列表。
   - 必须包含: id, name, visualType ('BASIC', 'SHOOTER', 'TANK', 'BOSS').
   - **动态更新**: 根据玩家的选择和门派，修改 NPC 的 \`attitude\` (FRIENDLY/NEUTRAL/HOSTILE) 和 \`factionQuests\`。
3. **环境与时间 (Context)**: 
   - 注意传入的 **时间 (Time)** 和 **位置**。
   - 如果是深夜 (22:00-04:00)，NPC 可能会表现出困倦、警惕或在做秘密勾当。
   - 如果是 "CHAT" (闲聊) 动作，请根据 NPC 的性格生成一段简短的互动，不要开启长篇大论的主线，除非玩家声望极高。
4. **因果律与抉择**: 
   - 玩家的门派 (Faction) 和声望 (Reputation) 必须影响 NPC 的反应。
   - **长老 (Elder) 特殊逻辑**: 
     - 初始对话提供分支：[礼数] 晚辈拜见 (Friendly), [威胁] 老东西交出地图 (Hostile), [门派] 亮出身份 (Faction check).
     - 如果玩家展现正派礼数，长老 attitude=FRIENDLY，发布 "investigate_scout" (侦查) 任务到 factionQuests。
     - 如果玩家表现出“魔教”特征或进行威胁，长老 attitude=HOSTILE，清空 factionQuests 并可能呼叫守卫。
   - 在 \`choices\` 中提供 2-3 个具有明显倾向的选项，引导后续剧情分支。
`;

// Shared Schema Definition
const STORY_RESPONSE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        script: {
            type: Type.ARRAY,
            description: "An ordered list of dialogue lines or narration events.",
            items: {
                type: Type.OBJECT,
                properties: {
                    speaker: { type: Type.STRING, description: "Name of speaker, 'Player', or 'Narrator'" },
                    text: { type: Type.STRING, description: "The content of the dialogue or narration" },
                    emotion: { type: Type.STRING, description: "Optional: 'neutral', 'angry', 'happy', 'shocked'" }
                }
            }
        },
        region_update: { 
            type: Type.OBJECT,
            properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                factionInfluence: { type: Type.STRING },
                environment: { type: Type.STRING },
                type: { type: Type.STRING, description: "MapType: 'GRASSLAND' or 'ICE_WORLD'" }
            }
        },
        npcs: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    faction: { type: Type.STRING },
                    attitude: { type: Type.STRING },
                    visualType: { type: Type.STRING, description: "'BASIC', 'SHOOTER', 'TANK', or 'BOSS'" },
                    factionQuests: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
            }
        },
        profile_update: {
            type: Type.OBJECT,
            properties: {
                faction: { type: Type.STRING },
                rank: { type: Type.STRING },
                reputation_change: { 
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            factionId: { type: Type.STRING },
                            amount: { type: Type.NUMBER }
                        }
                    }
                },
                new_skills: { 
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                }
            }
        },
        choices: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
        }
    }
};

export class StoryAgentService {
    private ai: GoogleGenAI;
    private apiKey: string;
    
    constructor() {
        this.apiKey = process.env.API_KEY || '';
        this.ai = new GoogleGenAI({ apiKey: this.apiKey });
    }

    private parseResponse(text: string): any {
        try {
            const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(cleanText);
        } catch (e) {
            console.error("Failed to parse AI story response:", e);
            return {
                script: [{ speaker: "System", text: "天机混乱 (JSON Error)", emotion: "neutral" }],
                npcs: [],
                choices: ["重试"]
            };
        }
    }

    public async startStory(characterClass: string): Promise<any> {
        const model = 'gemini-2.5-flash';
        const prompt = `
        玩家开始新游戏。职业: ${characterClass}。
        生成初始场景（客栈或门派外围）。
        返回一段包含 3-5 句对话的 script。
        `;

        try {
            const response = await this.ai.models.generateContent({
                model: model,
                contents: prompt,
                config: {
                    systemInstruction: WUXIA_AGENT_INSTRUCTION,
                    responseMimeType: "application/json",
                    responseSchema: STORY_RESPONSE_SCHEMA
                }
            });
            return this.parseResponse(response.text || "{}");
        } catch (error) {
            console.error("Story Init Error:", error);
            return null;
        }
    }

    public async processAction(
        action: string, 
        context: { 
            region: StoryRegion, 
            npcs: StoryNPC[], 
            profile: PlayerProfile,
            time: string 
        }
    ): Promise<any> {
        const model = 'gemini-2.5-flash';
        const prompt = `
        当前时间: ${context.time}
        区域: ${context.region.name}
        周边NPC: ${context.npcs.map(n => `${n.name} [${n.attitude}, ${n.faction}]`).join(', ')}
        玩家身份: ${context.profile.rank} (${context.profile.faction})
        
        玩家动作: "${action}"
        
        请推进剧情。如果动作为 CHAT，请生成一段符合当前时间、NPC性格和玩家身份的闲聊对话。
        `;

        try {
            const response = await this.ai.models.generateContent({
                model: model,
                contents: prompt,
                config: {
                    systemInstruction: WUXIA_AGENT_INSTRUCTION,
                    responseMimeType: "application/json",
                    responseSchema: STORY_RESPONSE_SCHEMA
                }
            });
            return this.parseResponse(response.text || "{}");
        } catch (error) {
            console.error("Story Action Error:", error);
            return null;
        }
    }
}

export const storyAgent = new StoryAgentService();