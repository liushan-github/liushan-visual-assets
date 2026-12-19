import { AGENT_SKILLS, executeAgentSkill, type SkillExecutionResult } from './skillsEngine';

export interface SkillRecipe {
  schemaVersion: '1.0';
  skillId: string;
  prompt: string;
}

// Only the inputs cross the trust boundary. Never revive TSX, a resolved
// component tree, event handlers or a previously evaluated tool response.
export const recipeSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: '柳杉可视化素材库 · Skill 配方',
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'skillId', 'prompt'],
  properties: {
    schemaVersion: { const: '1.0' },
    skillId: { type: 'string', enum: AGENT_SKILLS.map((skill) => skill.id) },
    prompt: { type: 'string', minLength: 1, maxLength: 4000, pattern: '\\S' },
  },
} as const;

export const recipeLimit = 64 * 1024;

export function validatePrompt(raw: unknown, skillId?: string): string {
  if (typeof raw !== 'string' || !raw.trim()) throw new Error('请填写需求文本 prompt。');
  const text = raw.trim();
  if (Array.from(text).length > 4000) throw new Error('需求不能超过 4000 个字符。');
  const selected = AGENT_SKILLS.find((skill) => skill.id === skillId);
  if (skillId !== undefined && !selected) throw new Error('找不到这个技能，请检查 skillId。');
  const command = text.match(/(?:^|\s)(\/dv-[a-z0-9_-]*)/i)?.[1].toLowerCase();
  if (command) {
    const explicit = AGENT_SKILLS.find((skill) => skill.triggers[0] === command);
    if (!explicit) throw new Error('不支持命令 ' + command + '，请选择已列出的技能。');
    if (selected && selected !== explicit)
      throw new Error('命令与 skillId 不匹配，应使用 ' + explicit.id + '。');
  }
  return text;
}

function validated(value: unknown): SkillRecipe {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('配方应是一个 JSON 对象。');
  const input = value as Record<string, unknown>;
  if (input.schemaVersion !== '1.0')
    throw new Error('仅支持 schemaVersion 为 "1.0" 的配方。请导入 recipe.json。');
  if (Object.keys(input).some((key) => !Object.hasOwnProperty.call(recipeSchema.properties, key)))
    throw new Error('配方只能包含 schemaVersion、skillId 和 prompt。');
  if (typeof input.skillId !== 'string') throw new Error('配方缺少技能 ID（skillId）。');
  return {
    schemaVersion: '1.0',
    skillId: input.skillId,
    prompt: validatePrompt(input.prompt, input.skillId),
  };
}

export function parseRecipe(raw: string): SkillRecipe {
  if (new TextEncoder().encode(raw).length > recipeLimit) throw new Error('配方文件不能超过 64 KB。');
  let value: unknown;
  try {
    value = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('JSON 格式有误，请检查引号、逗号和括号。');
  }
  return validated(value);
}

export function createRecipe(result: SkillExecutionResult): SkillRecipe {
  return validated({ schemaVersion: '1.0', skillId: result.skill.id, prompt: result.prompt });
}

export function executeRecipe(input: SkillRecipe): SkillExecutionResult {
  const { prompt, skillId } = validated(input);
  return executeAgentSkill(prompt, skillId);
}
