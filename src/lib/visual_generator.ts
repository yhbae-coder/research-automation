/**
 * OnAir - Visual Generator
 * 이미지 생성 파이프라인 (Nano Banana Pro / Imagen 3)
 *
 * - 제품 누끼 + 배경 합성
 * - Outpainting / Inpainting 지원
 */

import type { Strategy, VisualConstraints } from '../types/index.js';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/images/generations';
const FALLBACK_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// ============================================
// 이미지 생성 옵션
// ============================================
interface GenerationOptions {
  width?: number;
  height?: number;
  style?: 'photorealistic' | 'digital-art' | 'anime';
  negativePrompt?: string;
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
    photorealistic: 'photorealistic, professional photography, high-end commercial shot',
    'digital-art': 'digital art, modern design, clean aesthetic',
    anime: 'anime style, vibrant colors, stylized',
  };

  const parts = [
    basePrompt,
    `color palette featuring ${constraints.primaryColor}`,
    `${constraints.mood} atmosphere`,
    `${constraints.lightingAngle} lighting`,
    styleKeywords[options.style ?? 'photorealistic'],
    '8k resolution, high detail, sharp focus',
  ];

  return parts.join(', ');
}

// ============================================
// 네거티브 프롬프트 기본값
// ============================================
const DEFAULT_NEGATIVE_PROMPT = [
  'text',
  'watermark',
  'logo',
  'blurry',
  'low quality',
  'distorted',
  'deformed',
  'ugly',
  'duplicate',
  'out of frame',
  'cropped',
].join(', ');

// ============================================
// F-03. 이미지 생성 (OpenRouter Image API)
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

  // 프롬프트 구성
  const enhancedPrompt = enhancePrompt(
    strategy.visualPrompt,
    constraints,
    options
  );

  // 배너 사이즈 (기본: 1200x628 - Facebook/Instagram 광고 권장)
  const width = options.width ?? 1200;
  const height = options.height ?? 628;

  try {
    // OpenRouter 이미지 생성 API 호출
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://onair.app',
        'X-Title': 'OnAir Banner Generator',
      },
      body: JSON.stringify({
        model: 'google/imagen-3',
        prompt: enhancedPrompt,
        n: 1,
        size: `${width}x${height}`,
        response_format: 'url',
      }),
    });

    if (response.ok) {
      const data = await response.json() as {
        data: Array<{ url: string }>;
      };
      console.log('[Visual] 이미지 생성 완료');
      return data.data[0].url;
    }

    // 이미지 생성 API가 없는 경우 fallback 처리
    console.log('[Visual] 이미지 API 미지원, 플레이스홀더 URL 반환');
    return generatePlaceholderUrl(strategy, constraints, width, height);
  } catch (error) {
    console.error('[Visual] 이미지 생성 실패:', error);
    return generatePlaceholderUrl(strategy, constraints, width, height);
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
  const batchSize = 3; // 동시 처리 수 제한

  for (let i = 0; i < strategies.length; i += batchSize) {
    const batch = strategies.slice(i, i + batchSize);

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

    // Rate limiting
    if (i + batchSize < strategies.length) {
      await sleep(1000);
    }
  }

  console.log(`[Visual] 총 ${results.size}개 이미지 생성 완료`);
  return results;
}

// ============================================
// 제품 이미지 합성 (Compositing)
// ============================================
export async function compositeProductImage(
  backgroundUrl: string,
  productImageUrl: string,
  position: 'center' | 'left' | 'right' = 'center'
): Promise<string> {
  // TODO: 실제 구현시 이미지 합성 API 사용
  // 현재는 백그라운드 URL 반환
  console.log(`[Visual] 제품 합성: ${position} 위치`);
  return backgroundUrl;
}

// ============================================
// 플레이스홀더 URL 생성 (개발/테스트용)
// ============================================
function generatePlaceholderUrl(
  strategy: Strategy,
  constraints: VisualConstraints,
  width: number,
  height: number
): string {
  // 색상에서 '#' 제거
  const bgColor = constraints.primaryColor.replace('#', '');
  const textColor = getContrastColor(constraints.primaryColor);

  // Placeholder.com 서비스 사용
  const text = encodeURIComponent(`L${strategy.awarenessLevel}-${strategy.psychTrigger.substring(0, 8)}`);
  return `https://via.placeholder.com/${width}x${height}/${bgColor}/${textColor}?text=${text}`;
}

// ============================================
// 대비 색상 계산
// ============================================
function getContrastColor(hexColor: string): string {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // 밝기 계산 (YIQ 공식)
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 128 ? '000000' : 'FFFFFF';
}

// ============================================
// 유틸리티
// ============================================
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================
// 이미지 프롬프트 템플릿
// ============================================
export const PROMPT_TEMPLATES = {
  minimal: (product: string) =>
    `minimal clean background, soft gradient, ${product} floating with gentle shadow, studio lighting, high-end commercial photography`,

  lifestyle: (product: string, context: string) =>
    `lifestyle photography, ${product} in use, ${context} setting, natural lighting, warm tones, authentic moment`,

  tech: (product: string) =>
    `futuristic tech environment, ${product} with holographic elements, neon accents, dark background, sci-fi aesthetic`,

  nature: (product: string) =>
    `${product} in natural setting, organic textures, green foliage background, golden hour lighting, eco-friendly vibes`,

  luxury: (product: string) =>
    `premium luxury setting, ${product} on marble surface, gold accents, dramatic lighting, high-end brand aesthetic`,

  dynamic: (product: string) =>
    `dynamic composition, ${product} with motion blur elements, energetic background, bold colors, action shot feel`,
};
