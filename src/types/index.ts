/**
 * OnAir - 타입 정의
 * 행동경제학 기반 광고 배너 자동 생성 시스템
 */

import { z } from 'zod';

// ============================================
// 인식 수준 (Eugene Schwartz's 5 Levels)
// ============================================
export const AwarenessLevel = {
  UNAWARE: 1,        // 증상 공감 ("목이 뻐근하신가요?")
  PROBLEM_AWARE: 2,  // 문제 정의 ("그거 거북목 초기입니다.")
  SOLUTION_AWARE: 3, // 해결책 제시 ("도수치료 대신 이 베개.")
  PRODUCT_AWARE: 4,  // 차별점 강조 ("특허받은 C커브 기술.")
  MOST_AWARE: 5,     // 혜택/행동 유도 ("오늘만 50% 할인.")
} as const;

export type AwarenessLevelType = typeof AwarenessLevel[keyof typeof AwarenessLevel];

// ============================================
// 심리 트리거 (Behavioral Economics)
// ============================================
export const PsychTriggers = [
  'Loss Aversion',      // 손실 회피
  'Social Proof',       // 사회적 증거
  'Scarcity',          // 희소성
  'Authority',         // 권위
  'Reciprocity',       // 상호성
  'Anchoring',         // 앵커링
  'Framing',           // 프레이밍
  'Endowment Effect',  // 소유 효과
  'FOMO',              // Fear of Missing Out
  'Bandwagon',         // 편승 효과
  'Curiosity Gap',     // 호기심 갭
  'Pain-Pleasure',     // 고통-쾌락 원리
] as const;

export type PsychTrigger = typeof PsychTriggers[number];

// ============================================
// 프로젝트 상태
// ============================================
export type ProjectStatus = 'ANALYZING' | 'GENERATING' | 'COMPLETED' | 'FAILED';

// ============================================
// Visual Constraints (Vision API 분석 결과)
// ============================================
export const VisualConstraintsSchema = z.object({
  primaryColor: z.string().describe('주요 색상 HEX 코드'),
  secondaryColors: z.array(z.string()).describe('보조 색상 HEX 코드 배열'),
  material: z.string().describe('재질 (예: plastic, metal, fabric)'),
  shape: z.string().describe('형태 설명'),
  lightingAngle: z.string().describe('조명 각도 (예: top-left, front)'),
  mood: z.string().describe('분위기 (예: premium, casual, tech)'),
  suggestedBackgrounds: z.array(z.string()).describe('추천 배경 스타일'),
});

export type VisualConstraints = z.infer<typeof VisualConstraintsSchema>;

// ============================================
// 전략 세트 (12-Grid 단위)
// ============================================
export interface Strategy {
  id?: string;
  projectId: string;
  awarenessLevel: AwarenessLevelType;
  psychTrigger: PsychTrigger;
  mainCopy: string;
  subCopy: string;
  visualPrompt: string;
  whyItWorks: string;
  generatedImageUrl?: string;
  figmaNodeId?: string;
}

// ============================================
// 프로젝트
// ============================================
export interface Project {
  id?: string;
  userInputTarget: string;
  productName: string;
  productFeatures: string;
  status: ProjectStatus;
  createdAt?: string;
}

// ============================================
// 자산
// ============================================
export type AssetType = 'PRODUCT_IMAGE' | 'REFERENCE_URL';

export interface Asset {
  id?: string;
  projectId: string;
  assetType: AssetType;
  analysisJson?: VisualConstraints;
  storageUrl: string;
}

// ============================================
// 사용자 입력
// ============================================
export interface UserInput {
  target: string;          // "누구에게 팔 것인가?" (예: 30대 직장인)
  productName: string;     // 제품명
  productFeatures: string; // 주요 특징
  imageUrl?: string;       // 제품 이미지 URL
  imageBase64?: string;    // 제품 이미지 Base64
}

// ============================================
// AI 모델 설정 (2026년 1월 기준 최신)
// ============================================
export const AIModels = {
  BRAIN: 'anthropic/claude-opus-4.5',              // 전략/카피/디렉팅 (최고 성능)
  VISION: 'google/gemini-3-pro-preview',           // 자산 분석 (멀티모달 리더)
  VISUAL: 'google/gemini-3-pro-image-preview',     // 이미지 생성 (Nano Banana Pro, 텍스트 94% 정확도)
  CRITIC: 'google/gemini-3-flash-preview',         // 논리 검증 (빠른 추론)
} as const;

// ============================================
// OpenRouter 응답 타입
// ============================================
export interface OpenRouterResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

// ============================================
// Figma 노드 타입
// ============================================
export interface FigmaNode {
  nodeId: string;
  type: 'IMAGE' | 'TEXT';
  name: string;
}

export interface FigmaExportResult {
  fileKey: string;
  nodeIds: string[];
  thumbnailUrl: string;
  editUrl: string;
}
