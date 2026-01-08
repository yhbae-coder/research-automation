/**
 * OnAir - AI 퍼포먼스 크리에이티브 디렉터
 * 행동경제학 기반 광고 배너 12종 자동 생성
 *
 * 파이프라인:
 * 1. Asset Injection: 사용자 입력 수집
 * 2. Vision Analysis: 제품 이미지 분석 (Gemini 2.0 Flash)
 * 3. Strategy Engine: 12가지 전략 수립 (Claude Opus + Critic)
 * 4. Visual Generator: 배너 이미지 생성 (Imagen 3)
 * 5. Figma Assembler: 최종 조립 및 내보내기
 */

import 'dotenv/config';
import type { UserInput, Strategy, VisualConstraints, Project } from './types/index.js';
import {
  createProject,
  createAsset,
  createStrategies,
  updateProjectStatus,
  updateStrategyImage,
  getProjectStrategies,
} from './lib/supabase.js';
import { analyzeProductImage, generateStrategies } from './lib/ai_engine.js';
import { generateBatchImages } from './lib/visual_generator.js';
import { assembleBanners, getFigmaEditUrl, type AssemblyResult } from './lib/figma_assembler.js';

// ============================================
// 파이프라인 결과 타입
// ============================================
export interface PipelineResult {
  success: boolean;
  project?: Project;
  strategies?: Strategy[];
  figmaResult?: AssemblyResult;
  error?: string;
  timing?: {
    total: number;
    vision: number;
    strategy: number;
    visual: number;
    assembly: number;
  };
}

// ============================================
// 메인 파이프라인
// ============================================
export async function runPipeline(input: UserInput): Promise<PipelineResult> {
  const startTime = Date.now();
  const timing = {
    total: 0,
    vision: 0,
    strategy: 0,
    visual: 0,
    assembly: 0,
  };

  console.log('\n' + '='.repeat(60));
  console.log('🎬 OnAir - AI 퍼포먼스 크리에이티브 디렉터');
  console.log('='.repeat(60));
  console.log(`\n📦 제품: ${input.productName}`);
  console.log(`👤 타겟: ${input.target}`);
  console.log(`✨ 특징: ${input.productFeatures}\n`);

  let project: Project | undefined;
  let visualConstraints: VisualConstraints | undefined;
  let strategies: Strategy[] = [];
  let figmaResult: AssemblyResult | undefined;

  try {
    // ─────────────────────────────────────────────
    // Step 1: 프로젝트 생성
    // ─────────────────────────────────────────────
    console.log('[1/5] 프로젝트 초기화...');

    if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
      project = await createProject({
        target: input.target,
        productName: input.productName,
        productFeatures: input.productFeatures,
      });
      console.log(`      프로젝트 ID: ${project.id}`);
    } else {
      // Supabase 없이 로컬 실행
      project = {
        id: `local-${Date.now()}`,
        userInputTarget: input.target,
        productName: input.productName,
        productFeatures: input.productFeatures,
        status: 'ANALYZING',
      };
      console.log('      [로컬 모드] Supabase 미연결');
    }

    // ─────────────────────────────────────────────
    // Step 2: Vision Analysis (F-01)
    // ─────────────────────────────────────────────
    console.log('\n[2/5] 제품 이미지 분석 (Vision)...');
    const visionStart = Date.now();

    if (input.imageUrl) {
      visualConstraints = await analyzeProductImage(input.imageUrl);

      // 자산 저장
      if (project.id && process.env.SUPABASE_URL) {
        await createAsset({
          projectId: project.id,
          assetType: 'PRODUCT_IMAGE',
          storageUrl: input.imageUrl,
          analysisJson: visualConstraints,
        });
      }
    } else {
      // 기본 비주얼 제약 조건
      visualConstraints = {
        primaryColor: '#2563EB',
        secondaryColors: ['#1E40AF', '#3B82F6'],
        material: 'digital',
        shape: 'standard',
        lightingAngle: 'front',
        mood: 'professional',
        suggestedBackgrounds: [
          'minimal gradient background',
          'modern office setting',
          'abstract tech environment',
        ],
      };
      console.log('      [기본값] 이미지 URL 미제공, 기본 스타일 적용');
    }

    timing.vision = Date.now() - visionStart;
    console.log(`      분석 완료: ${visualConstraints.mood} 분위기, ${visualConstraints.primaryColor} 색상`);

    // ─────────────────────────────────────────────
    // Step 3: Strategy Generation (F-02)
    // ─────────────────────────────────────────────
    console.log('\n[3/5] 전략 매트릭스 생성 (Brain + Critic)...');
    const strategyStart = Date.now();

    if (project.id && process.env.SUPABASE_URL) {
      await updateProjectStatus(project.id, 'GENERATING');
    }

    strategies = await generateStrategies(input, visualConstraints, project.id!);

    // 전략 저장
    if (project.id && process.env.SUPABASE_URL) {
      strategies = await createStrategies(strategies);
    } else {
      // 로컬 모드: ID 할당
      strategies = strategies.map((s, i) => ({
        ...s,
        id: `strategy-${i + 1}`,
      }));
    }

    timing.strategy = Date.now() - strategyStart;
    console.log(`      ${strategies.length}개 전략 생성 완료`);

    // 전략 요약 출력
    console.log('\n      📊 전략 매트릭스:');
    strategies.forEach((s, i) => {
      console.log(`         ${i + 1}. [L${s.awarenessLevel}] ${s.psychTrigger}: "${s.mainCopy}"`);
    });

    // ─────────────────────────────────────────────
    // Step 4: Visual Generation (F-03)
    // ─────────────────────────────────────────────
    console.log('\n[4/5] 배너 이미지 생성 (Visual)...');
    const visualStart = Date.now();

    const imageUrls = await generateBatchImages(
      strategies,
      visualConstraints,
      input.imageUrl
    );

    // 이미지 URL 업데이트
    for (const [strategyId, imageUrl] of imageUrls) {
      const strategy = strategies.find((s) => s.id === strategyId);
      if (strategy) {
        strategy.generatedImageUrl = imageUrl;

        if (project.id && process.env.SUPABASE_URL) {
          await updateStrategyImage(strategyId, imageUrl);
        }
      }
    }

    timing.visual = Date.now() - visualStart;
    console.log(`      ${imageUrls.size}개 이미지 생성 완료`);

    // ─────────────────────────────────────────────
    // Step 5: Figma Assembly (F-04)
    // ─────────────────────────────────────────────
    console.log('\n[5/5] Figma 조립 및 내보내기...');
    const assemblyStart = Date.now();

    const figmaTemplateKey = process.env.FIGMA_TEMPLATE_FILE_KEY;

    if (figmaTemplateKey && process.env.FIGMA_ACCESS_TOKEN) {
      figmaResult = await assembleBanners(figmaTemplateKey, strategies, imageUrls);
      console.log(`      Figma 파일: ${figmaResult.editUrl}`);
    } else {
      console.log('      [스킵] Figma 토큰 미설정');
      figmaResult = {
        fileKey: 'demo',
        slots: strategies.map((s) => ({
          strategyId: s.id!,
          nodeId: `node-${s.id}`,
        })),
        editUrl: 'https://www.figma.com (데모 모드)',
      };
    }

    timing.assembly = Date.now() - assemblyStart;

    // 프로젝트 완료
    if (project.id && process.env.SUPABASE_URL) {
      await updateProjectStatus(project.id, 'COMPLETED');
    }

    timing.total = Date.now() - startTime;

    // ─────────────────────────────────────────────
    // 결과 출력
    // ─────────────────────────────────────────────
    console.log('\n' + '='.repeat(60));
    console.log('✅ 파이프라인 완료!');
    console.log('='.repeat(60));
    console.log(`\n⏱️  소요 시간:`);
    console.log(`   - Vision 분석: ${(timing.vision / 1000).toFixed(1)}초`);
    console.log(`   - 전략 생성: ${(timing.strategy / 1000).toFixed(1)}초`);
    console.log(`   - 이미지 생성: ${(timing.visual / 1000).toFixed(1)}초`);
    console.log(`   - Figma 조립: ${(timing.assembly / 1000).toFixed(1)}초`);
    console.log(`   - 총 시간: ${(timing.total / 1000).toFixed(1)}초`);

    if (figmaResult) {
      console.log(`\n🎨 Figma에서 편집: ${figmaResult.editUrl}`);
    }

    console.log('\n');

    return {
      success: true,
      project,
      strategies,
      figmaResult,
      timing,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('\n❌ 파이프라인 실패:', errorMessage);

    if (project?.id && process.env.SUPABASE_URL) {
      await updateProjectStatus(project.id, 'FAILED').catch(() => {});
    }

    return {
      success: false,
      project,
      strategies,
      error: errorMessage,
      timing,
    };
  }
}

// ============================================
// CLI 실행
// ============================================
async function main() {
  // 환경변수 체크
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('❌ OPENROUTER_API_KEY 환경변수가 설정되지 않았습니다.');
    console.log('\n설정 방법:');
    console.log('  export OPENROUTER_API_KEY="your-api-key"');
    console.log('  또는 .env 파일에 추가');
    process.exit(1);
  }

  // CLI 인자 또는 기본값
  const args = process.argv.slice(2);

  let input: UserInput;

  if (args.length >= 3) {
    input = {
      target: args[0],
      productName: args[1],
      productFeatures: args[2],
      imageUrl: args[3], // 선택적
    };
  } else {
    // 데모 입력
    console.log('📝 데모 모드로 실행합니다.\n');
    console.log('사용법: npx tsx src/index.ts "<타겟>" "<제품명>" "<특징>" [이미지URL]\n');

    input = {
      target: '30대 직장인, 재택근무로 인한 거북목과 어깨 통증에 시달리는 사람',
      productName: '에르고 넥 베개',
      productFeatures: '특허받은 C커브 디자인, 메모리폼 소재, 수면 중 자연스러운 목 교정, 세탁 가능한 커버',
      // imageUrl: 'https://example.com/product.jpg',
    };
  }

  const result = await runPipeline(input);

  if (!result.success) {
    process.exit(1);
  }

  // 전략 상세 출력
  if (result.strategies && result.strategies.length > 0) {
    console.log('\n📋 생성된 전략 상세:');
    console.log('-'.repeat(60));

    result.strategies.forEach((s, i) => {
      console.log(`\n[${i + 1}] Level ${s.awarenessLevel} - ${s.psychTrigger}`);
      console.log(`    메인: ${s.mainCopy}`);
      console.log(`    서브: ${s.subCopy}`);
      console.log(`    이유: ${s.whyItWorks}`);
      if (s.generatedImageUrl) {
        console.log(`    이미지: ${s.generatedImageUrl.substring(0, 60)}...`);
      }
    });
  }
}

// 직접 실행 시
main().catch(console.error);

// 모듈 내보내기
export { runPipeline as default };
export type { UserInput, Strategy, VisualConstraints, Project };
