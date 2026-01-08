# OnAir - AI 퍼포먼스 크리에이티브 디렉터

> 행동경제학 기반 전략 수립과 Figma 연동을 통한 전문가급 광고 배너 12종 자동 생성

## 핵심 가치

1. **Logical:** 유진 슈워츠의 5단계 인식 수준에 맞춘 타겟별 설득 논리 자동 수립
2. **Visual:** 제품의 디테일을 보존하며(Identity Retention), 맥락에 맞는 배경 합성
3. **Editable:** 레이어가 분리된 Figma 파일로 제공하여 수정 용이성 극대화

## 아키텍처

```
사용자 입력 → Vision 분석 (Gemini) → 전략 생성 (Claude Opus)
                                            ↓
                                    Critic 검증 (DeepSeek)
                                            ↓
                        이미지 생성 (Imagen 3) → Figma 조립 → 12-Grid 결과
```

## AI 모델 구성

| 역할 | 모델 | 용도 |
|-----|------|-----|
| Brain | Claude Opus | 전략/카피/디렉팅 |
| Vision | Gemini 2.0 Flash | 제품 이미지 분석 |
| Visual | Imagen 3 | 배너 이미지 생성 |
| Critic | DeepSeek R1 | 논리적 결함 검증 |

## 설치

```bash
npm install
```

## 환경변수 설정

```bash
cp .env.example .env
```

필수 환경변수:
- `OPENROUTER_API_KEY`: OpenRouter API 키

선택 환경변수:
- `SUPABASE_URL`: Supabase 프로젝트 URL
- `SUPABASE_ANON_KEY`: Supabase Anonymous Key
- `FIGMA_ACCESS_TOKEN`: Figma Personal Access Token
- `FIGMA_TEMPLATE_FILE_KEY`: Figma 템플릿 파일 키

## 사용법

### CLI 실행

```bash
# 데모 모드
npm run generate

# 직접 입력
npx tsx src/index.ts "30대 직장인" "에르고 넥 베개" "특허 C커브 디자인" [이미지URL]
```

### 프로그래매틱 사용

```typescript
import { runPipeline } from './src/index.js';

const result = await runPipeline({
  target: '30대 직장인, 재택근무자',
  productName: '에르고 넥 베개',
  productFeatures: '특허 C커브 디자인, 메모리폼',
  imageUrl: 'https://example.com/product.jpg',
});

console.log(result.strategies); // 12개 전략
console.log(result.figmaResult.editUrl); // Figma 편집 URL
```

## 파이프라인 흐름

1. **Asset Injection**: 타겟, 제품명, 특징, 이미지 입력
2. **Vision Analysis**: Gemini가 제품 색상, 재질, 분위기 분석 → `visual_constraints.json`
3. **Strategy Generation**: Claude Opus가 5단계 인식 수준 × 심리 트리거로 12개 전략 생성
4. **Critic Validation**: DeepSeek R1이 "광고스럽거나 논리 약한" 전략 검출
5. **Visual Generation**: Imagen 3이 전략별 배경 이미지 생성
6. **Figma Assembly**: 텍스트와 이미지를 Figma 템플릿에 조립

## 12-Grid 전략 배분

| 인식 수준 | 개수 | 특징 |
|----------|-----|------|
| Level 1 (Unaware) | 2개 | 증상/상황 공감 |
| Level 2 (Problem Aware) | 2개 | 문제 정의 |
| Level 3 (Solution Aware) | 3개 | 해결책 제시 |
| Level 4 (Product Aware) | 3개 | 차별점 강조 |
| Level 5 (Most Aware) | 2개 | 혜택/행동 유도 |

## Supabase 스키마

SQL 마이그레이션은 `src/lib/supabase.ts`의 `MIGRATION_SQL` 상수를 참조하세요.

```sql
-- projects: 프로젝트 메타데이터
-- assets: 제품 이미지 및 분석 결과
-- strategies: 12개 전략 세트
```

## 개발

```bash
# 개발 모드 (watch)
npm run dev

# 빌드
npm run build

# 실행
npm start
```

---

## 기존 Research Automation

iOS Shortcuts에서 리서치를 트리거하는 기능은 `scripts/research.py`에 있습니다.

```
iOS Shortcuts → GitHub API → GitHub Actions → Tavily 검색 → OpenRouter 분석 → 노션 저장
```

### 필요한 Secrets
- `TAVILY_API_KEY`: Tavily 검색 API 키
- `OPENROUTER_API_KEY`: OpenRouter API 키
- `NOTION_API_KEY`: Notion API 키
