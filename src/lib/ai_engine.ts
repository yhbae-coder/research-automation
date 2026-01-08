/**
 * OnAir - AI 엔진
 * OpenRouter를 통한 멀티모달 AI 파이프라인
 *
 * - Vision (Gemini 2.0 Flash): 제품 이미지 분석
 * - Brain (Claude Opus): 전략/카피 생성
 * - Critic (DeepSeek R1): 논리 검증
 */

import type {
  VisualConstraints,
  Strategy,
  UserInput,
  OpenRouterResponse,
  AwarenessLevelType,
  PsychTrigger,
} from '../types/index.js';
import { AIModels, AwarenessLevel, PsychTriggers, VisualConstraintsSchema } from '../types/index.js';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// ============================================
// OpenRouter API 호출 헬퍼
// ============================================
async function callOpenRouter(
  model: string,
  messages: Array<{ role: string; content: string | object[] }>,
  options: { maxTokens?: number; temperature?: number } = {}
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('Missing OPENROUTER_API_KEY environment variable');
  }

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://onair.app',
      'X-Title': 'OnAir Banner Generator',
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: options.maxTokens ?? 4096,
      temperature: options.temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
  }

  const data = (await response.json()) as OpenRouterResponse;
  return data.choices[0].message.content;
}

// ============================================
// F-01. Vision Analysis (Gemini 2.0 Flash)
// ============================================
export async function analyzeProductImage(
  imageUrl: string
): Promise<VisualConstraints> {
  console.log('[Vision] 제품 이미지 분석 시작...');

  const systemPrompt = `당신은 전문 제품 사진가이자 컬러리스트입니다.
제품 사진을 분석하여 다음 정보를 JSON 형식으로 반환하세요:

1. primaryColor: 제품의 주요 색상 (HEX 코드, 예: "#FF5733")
2. secondaryColors: 보조 색상 배열 (HEX 코드 배열)
3. material: 재질 (예: plastic, metal, fabric, glass, wood, leather)
4. shape: 형태 설명 (예: "rectangular with rounded corners")
5. lightingAngle: 추정되는 조명 각도 (예: "top-left 45°", "front diffused")
6. mood: 제품이 주는 분위기 (예: premium, casual, tech, natural, playful)
7. suggestedBackgrounds: 이 제품에 어울리는 배경 스타일 3가지 추천

반드시 유효한 JSON만 반환하세요. 마크다운이나 설명 텍스트 없이 순수 JSON만 출력하세요.`;

  const userContent = [
    {
      type: 'text',
      text: '이 제품 사진을 분석해주세요.',
    },
    {
      type: 'image_url',
      image_url: { url: imageUrl },
    },
  ];

  const result = await callOpenRouter(
    AIModels.VISION,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    { temperature: 0.3 }
  );

  // JSON 파싱 (```json 블록 제거 처리)
  let jsonStr = result.trim();
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }

  try {
    const parsed = JSON.parse(jsonStr);
    const validated = VisualConstraintsSchema.parse(parsed);
    console.log('[Vision] 분석 완료:', validated.mood);
    return validated;
  } catch (error) {
    console.error('[Vision] JSON 파싱 실패, 기본값 사용');
    // 기본값 반환
    return {
      primaryColor: '#333333',
      secondaryColors: ['#666666', '#999999'],
      material: 'unknown',
      shape: 'standard product shape',
      lightingAngle: 'front',
      mood: 'neutral',
      suggestedBackgrounds: ['minimal white studio', 'gradient abstract', 'lifestyle scene'],
    };
  }
}

// ============================================
// F-02. Strategy Engine (Claude Opus)
// ============================================
const AWARENESS_DESCRIPTIONS: Record<AwarenessLevelType, string> = {
  1: 'Unaware - 고객이 문제조차 인식하지 못함. 증상/상황 공감으로 시작',
  2: 'Problem Aware - 고객이 문제는 알지만 해결책을 모름. 문제 정의 및 공감',
  3: 'Solution Aware - 해결책 유형은 알지만 우리 제품을 모름. 솔루션 카테고리 내 차별화',
  4: 'Product Aware - 우리 제품을 알지만 확신이 없음. 구체적 증거와 차별점 강조',
  5: 'Most Aware - 구매 직전 단계. 강력한 CTA와 혜택/긴박감 제공',
};

export async function generateStrategies(
  input: UserInput,
  visualConstraints: VisualConstraints,
  projectId: string
): Promise<Strategy[]> {
  console.log('[Brain] 전략 매트릭스 생성 시작...');

  const systemPrompt = `당신은 세계 최고의 퍼포먼스 마케터이자 행동경제학 전문가입니다.
유진 슈워츠의 5단계 인식 수준(Awareness Levels)과 행동경제학 원리를 결합하여
광고 배너 전략을 수립합니다.

## 인식 수준별 전략
${Object.entries(AWARENESS_DESCRIPTIONS).map(([k, v]) => `- Level ${k}: ${v}`).join('\n')}

## 사용 가능한 심리 트리거
${PsychTriggers.join(', ')}

## 제품 비주얼 분석 결과
- 주요 색상: ${visualConstraints.primaryColor}
- 재질: ${visualConstraints.material}
- 분위기: ${visualConstraints.mood}
- 추천 배경: ${visualConstraints.suggestedBackgrounds.join(', ')}

## 출력 형식
정확히 12개의 전략을 JSON 배열로 반환하세요. 각 전략은 다음 구조를 가집니다:
{
  "awarenessLevel": 1-5 사이의 숫자,
  "psychTrigger": "사용된 심리 트리거",
  "mainCopy": "메인 카피 (15자 이내)",
  "subCopy": "서브 카피 (30자 이내)",
  "visualPrompt": "배경 이미지 생성을 위한 영문 프롬프트",
  "whyItWorks": "이 전략이 효과적인 이유 (한국어, 2문장)"
}

12개 전략 배분:
- Level 1 (Unaware): 2개
- Level 2 (Problem Aware): 2개
- Level 3 (Solution Aware): 3개
- Level 4 (Product Aware): 3개
- Level 5 (Most Aware): 2개

각 전략은 서로 다른 심리 트리거를 사용하세요.
반드시 유효한 JSON 배열만 반환하세요.`;

  const userPrompt = `다음 제품에 대한 12개의 광고 배너 전략을 수립해주세요.

## 타겟 고객
${input.target}

## 제품 정보
- 제품명: ${input.productName}
- 주요 특징: ${input.productFeatures}

JSON 배열 형식으로 12개의 전략을 반환해주세요.`;

  const result = await callOpenRouter(
    AIModels.BRAIN,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    { maxTokens: 8192, temperature: 0.8 }
  );

  // JSON 파싱
  let jsonStr = result.trim();
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }

  let strategies: Strategy[];
  try {
    const parsed = JSON.parse(jsonStr) as Array<{
      awarenessLevel: number;
      psychTrigger: string;
      mainCopy: string;
      subCopy: string;
      visualPrompt: string;
      whyItWorks: string;
    }>;

    strategies = parsed.map((s) => ({
      projectId,
      awarenessLevel: s.awarenessLevel as AwarenessLevelType,
      psychTrigger: s.psychTrigger as PsychTrigger,
      mainCopy: s.mainCopy,
      subCopy: s.subCopy,
      visualPrompt: s.visualPrompt,
      whyItWorks: s.whyItWorks,
    }));
  } catch (error) {
    throw new Error(`Failed to parse strategy JSON: ${error}`);
  }

  console.log(`[Brain] ${strategies.length}개 전략 초안 생성 완료`);

  // Critic 검증
  const validatedStrategies = await validateWithCritic(strategies, input);
  console.log(`[Brain] Critic 검증 후 ${validatedStrategies.length}개 전략 확정`);

  return validatedStrategies;
}

// ============================================
// Critic Validation (DeepSeek R1)
// ============================================
async function validateWithCritic(
  strategies: Strategy[],
  input: UserInput
): Promise<Strategy[]> {
  console.log('[Critic] 전략 논리 검증 시작...');

  const systemPrompt = `당신은 비판적 마케팅 전문가입니다. 광고 카피와 전략을 검토하여 문제점을 찾습니다.

## 검증 기준
1. 논리적 일관성: 타겟과 메시지가 맞는가?
2. 신뢰성: "광고스럽거나" 과장된 표현이 있는가?
3. 명확성: 카피가 명확하고 이해하기 쉬운가?
4. 차별화: 경쟁사와 구별되는 메시지인가?

## 출력 형식
각 전략에 대해 JSON 객체를 반환하세요:
{
  "index": 전략 인덱스 (0부터),
  "isValid": true/false,
  "issue": "문제점 설명 (isValid가 false일 때만)",
  "suggestion": "개선 제안 (isValid가 false일 때만)"
}

JSON 배열로 모든 전략의 검증 결과를 반환하세요.`;

  const strategySummary = strategies.map((s, i) => ({
    index: i,
    level: s.awarenessLevel,
    trigger: s.psychTrigger,
    mainCopy: s.mainCopy,
    subCopy: s.subCopy,
  }));

  const userPrompt = `다음 광고 전략들을 검증해주세요.

## 타겟: ${input.target}
## 제품: ${input.productName}

## 전략 목록:
${JSON.stringify(strategySummary, null, 2)}

각 전략의 유효성을 JSON 배열로 반환해주세요.`;

  try {
    const result = await callOpenRouter(
      AIModels.CRITIC,
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      { maxTokens: 4096, temperature: 0.3 }
    );

    // JSON 파싱
    let jsonStr = result.trim();
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const validations = JSON.parse(jsonStr) as Array<{
      index: number;
      isValid: boolean;
      issue?: string;
      suggestion?: string;
    }>;

    // 무효한 전략 로깅
    const invalidCount = validations.filter((v) => !v.isValid).length;
    if (invalidCount > 0) {
      console.log(`[Critic] ${invalidCount}개 전략에서 문제 발견`);
      validations
        .filter((v) => !v.isValid)
        .forEach((v) => {
          console.log(`  - Strategy ${v.index}: ${v.issue}`);
        });
    }

    // 현재는 모든 전략을 반환 (추후 재생성 로직 추가 가능)
    return strategies;
  } catch (error) {
    console.warn('[Critic] 검증 실패, 원본 전략 유지:', error);
    return strategies;
  }
}

// ============================================
// 전략 재생성 (Critic 피드백 반영)
// ============================================
export async function regenerateStrategy(
  originalStrategy: Strategy,
  feedback: string,
  input: UserInput,
  visualConstraints: VisualConstraints
): Promise<Strategy> {
  console.log('[Brain] 전략 재생성...');

  const systemPrompt = `당신은 퍼포먼스 마케터입니다. 피드백을 반영하여 광고 전략을 개선하세요.

## 제품 비주얼
- 주요 색상: ${visualConstraints.primaryColor}
- 분위기: ${visualConstraints.mood}

## 출력 형식
개선된 전략을 JSON 객체로 반환하세요:
{
  "awarenessLevel": ${originalStrategy.awarenessLevel},
  "psychTrigger": "사용된 심리 트리거",
  "mainCopy": "메인 카피",
  "subCopy": "서브 카피",
  "visualPrompt": "배경 이미지 프롬프트",
  "whyItWorks": "효과적인 이유"
}`;

  const userPrompt = `다음 전략을 개선해주세요.

## 원본 전략
- 메인 카피: ${originalStrategy.mainCopy}
- 서브 카피: ${originalStrategy.subCopy}

## 피드백
${feedback}

## 타겟: ${input.target}
## 제품: ${input.productName}

개선된 전략을 JSON으로 반환해주세요.`;

  const result = await callOpenRouter(
    AIModels.BRAIN,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    { temperature: 0.7 }
  );

  let jsonStr = result.trim();
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }

  const parsed = JSON.parse(jsonStr);
  return {
    ...originalStrategy,
    psychTrigger: parsed.psychTrigger,
    mainCopy: parsed.mainCopy,
    subCopy: parsed.subCopy,
    visualPrompt: parsed.visualPrompt,
    whyItWorks: parsed.whyItWorks,
  };
}
