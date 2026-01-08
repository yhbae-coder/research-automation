/**
 * OnAir - Visual Generator
 * 이미지 생성 파이프라인 (Nano Banana Pro / Gemini 3 Pro Image)
 *
 * 2026년 1월 기준 최신 모델:
 * - google/gemini-3-pro-image-preview (Nano Banana Pro)
 * - 텍스트 렌더링 94% 정확도
 * - 4K 해상도 지원
 */

import type { Strategy, VisualConstraints } from '../types/index.js';
import { AIModels } from '../types/index.js';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// ============================================
// 이미지 생성 옵션
// ============================================
interface GenerationOptions {
  aspectRatio?: '1:1' | '16:9' | '9:16' | '3:2' | '2:3' | '21:9';
  style?: 'photorealistic' | 'digital-art' | 'minimal' | 'luxury';
  outputFormat?: 'url' | 'base64';
}

// ============================================
// 프롬프트 향상 (Visual Constraints 반영)
// ============================================
function enhancePrompt(
  basePrompt: string,
  constraints: VisualConstraints,
  options: GenerationOptions = {}
): string {
  const styleKeywords = {
    photorealistic: 'photorealistic, professional product photography, high-end commercial shot, studio lighting',
    'digital-art': 'modern digital art, clean minimalist design, contemporary aesthetic',
    minimal: 'minimal clean background, soft gradient, elegant simplicity, white space',
    luxury: 'premium luxury aesthetic, sophisticated, gold accents, dramatic lighting',
  };

  const parts = [
    basePrompt,
    `harmonious color palette with ${constraints.primaryColor} as primary color`,
    `${constraints.mood} atmosphere and mood`,
    `professional ${constraints.lightingAngle} lighting setup`,
    styleKeywords[options.style ?? 'photorealistic'],
    'ultra high quality, sharp focus, professional advertising banner',
    'NO TEXT, NO WORDS, NO LETTERS, NO TYPOGRAPHY - background image only',
  ];

  return parts.join('. ');
}

// ============================================
// F-03. 이미지 생성 (Nano Banana Pro via OpenRouter)
// ============================================
export async function generateBannerImage(
  strategy: Strategy,
  constraints: VisualConstraints,
  productImageUrl?: string,
  options: GenerationOptions = {}
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('Missing OPENROUTER_API_KEY environment variable');
  }

  console.log(`[Visual] 배너 이미지 생성: Level ${strategy.awarenessLevel}, ${strategy.psychTrigger}`);

  // 프롬프트 구성 (한글 텍스트는 Figma에서 처리하므로 이미지에는 텍스트 제외)
  const enhancedPrompt = enhancePrompt(
    strategy.visualPrompt,
    constraints,
    options
  );

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://onair.app',
        'X-Title': 'OnAir Banner Generator',
      },
      body: JSON.stringify({
        model: AIModels.VISUAL, // google/gemini-3-pro-image-preview
        messages: [
          {
            role: 'user',
            content: `Generate a professional advertising banner background image.

Requirements:
- ${enhancedPrompt}
- Aspect ratio: ${options.aspectRatio ?? '16:9'} (wide banner format)
- Style: High-end commercial advertising
- IMPORTANT: Do NOT include any text, words, or typography in the image. This is a background image only.

The image should be suitable as a background for a Korean advertising banner where text will be overlaid separately.`,
          },
        ],
        // Nano Banana Pro 이미지 생성 설정
        modalities: ['image', 'text'],
        image_config: {
          aspect_ratio: options.aspectRatio ?? '16:9',
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Visual] API 오류:', response.status, errorText);
      throw new Error(`Image generation failed: ${response.status}`);
    }

    const data = await response.json() as {
      choices: Array<{
        message: {
          content: string | Array<{
            type: string;
            image_url?: { url: string };
            text?: string;
          }>;
        };
      }>;
    };

    // 응답에서 이미지 URL 추출
    const content = data.choices[0]?.message?.content;

    if (Array.isArray(content)) {
      // 멀티모달 응답 (이미지 + 텍스트)
      const imageContent = content.find(c => c.type === 'image_url' || c.type === 'image');
      if (imageContent?.image_url?.url) {
        console.log('[Visual] 이미지 생성 완료 (멀티모달)');
        return imageContent.image_url.url;
      }
    } else if (typeof content === 'string') {
      // URL이 포함된 텍스트 응답인지 확인
      const urlMatch = content.match(/https?:\/\/[^\s]+\.(jpg|jpeg|png|webp)/i);
      if (urlMatch) {
        console.log('[Visual] 이미지 생성 완료 (URL 추출)');
        return urlMatch[0];
      }
    }

    // 이미지 생성 실패 시 플레이스홀더 반환
    console.log('[Visual] 이미지 URL 추출 실패, 플레이스홀더 사용');
    return generatePlaceholderUrl(strategy, constraints);
  } catch (error) {
    console.error('[Visual] 이미지 생성 실패:', error);
    return generatePlaceholderUrl(strategy, constraints);
  }
}

// ============================================
// 배치 이미지 생성
// ============================================
export async function generateBatchImages(
  strategies: Strategy[],
  constraints: VisualConstraints,
  productImageUrl?: string,
  options: GenerationOptions = {}
): Promise<Map<string, string>> {
  console.log(`[Visual] ${strategies.length}개 배너 배치 생성 시작...`);

  const results = new Map<string, string>();
  const batchSize = 2; // Nano Banana Pro는 무거우므로 2개씩

  for (let i = 0; i < strategies.length; i += batchSize) {
    const batch = strategies.slice(i, i + batchSize);
    const progressPct = Math.round(((i + batch.length) / strategies.length) * 100);
    console.log(`[Visual] 진행률: ${progressPct}% (${i + batch.length}/${strategies.length})`);

    const batchPromises = batch.map(async (strategy) => {
      const imageUrl = await generateBannerImage(
        strategy,
        constraints,
        productImageUrl,
        options
      );
      return { strategyId: strategy.id!, imageUrl };
    });

    const batchResults = await Promise.all(batchPromises);
    batchResults.forEach(({ strategyId, imageUrl }) => {
      results.set(strategyId, imageUrl);
    });

    // Rate limiting (Nano Banana Pro API 제한 고려)
    if (i + batchSize < strategies.length) {
      await sleep(2000);
    }
  }

  console.log(`[Visual] 총 ${results.size}개 이미지 생성 완료`);
  return results;
}

// ============================================
// 플레이스홀더 URL 생성 (개발/테스트용)
// ============================================
function generatePlaceholderUrl(
  strategy: Strategy,
  constraints: VisualConstraints
): string {
  // 색상에서 '#' 제거
  const bgColor = constraints.primaryColor.replace('#', '') || '667eea';
  const textColor = getContrastColor(constraints.primaryColor);

  // 인식 수준별 그라데이션 색상
  const levelColors: Record<number, string> = {
    1: '667eea', // 보라 - Unaware
    2: '764ba2', // 자주 - Problem Aware
    3: '2196f3', // 파랑 - Solution Aware
    4: '4caf50', // 초록 - Product Aware
    5: 'ff9800', // 주황 - Most Aware
  };

  const color = levelColors[strategy.awarenessLevel] || bgColor;
  const label = encodeURIComponent(`L${strategy.awarenessLevel}`);

  // 더 예쁜 플레이스홀더 (실제 이미지 생성 전 미리보기용)
  return `https://via.placeholder.com/1200x628/${color}/${textColor}?text=${label}`;
}

// ============================================
// 대비 색상 계산
// ============================================
function getContrastColor(hexColor: string): string {
  const hex = (hexColor || '#667eea').replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 102;
  const g = parseInt(hex.substring(2, 4), 16) || 126;
  const b = parseInt(hex.substring(4, 6), 16) || 234;

  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 128 ? '000000' : 'ffffff';
}

// ============================================
// 유틸리티
// ============================================
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================
// 이미지 프롬프트 템플릿 (전략 레벨별)
// ============================================
export const PROMPT_TEMPLATES = {
  // Level 1: Unaware - 공감/상황 묘사
  empathy: (context: string) =>
    `Atmospheric scene showing ${context}, soft emotional lighting, relatable everyday moment, warm color tones`,

  // Level 2: Problem Aware - 문제 시각화
  problem: (issue: string) =>
    `Visual metaphor for ${issue}, subtle tension in composition, professional photography, thought-provoking imagery`,

  // Level 3: Solution Aware - 해결책 암시
  solution: (benefit: string) =>
    `Optimistic scene suggesting ${benefit}, bright hopeful lighting, positive atmosphere, clean modern aesthetic`,

  // Level 4: Product Aware - 프리미엄/신뢰
  premium: (product: string) =>
    `Luxury product showcase environment for ${product}, sophisticated backdrop, premium materials, high-end brand aesthetic`,

  // Level 5: Most Aware - 긴급/행동 유도
  urgent: () =>
    `Dynamic energetic background with bold colors, sense of momentum and opportunity, exciting vibrant atmosphere`,

  // 범용
  minimal: () =>
    `Clean minimal gradient background, soft pastel colors, elegant simplicity, professional advertising backdrop`,

  lifestyle: (context: string) =>
    `Authentic lifestyle scene, ${context} environment, natural lighting, warm inviting atmosphere`,
};
