# OnAir - AI 퍼포먼스 크리에이티브 디렉터

> 행동경제학 기반 전략 수립과 전문가급 광고 배너 12종 자동 생성
>
> **비개발자도 쉽게 사용 가능한 웹 UI 제공!**

## 빠른 시작 (5분)

```bash
# 1. 설치
npm install

# 2. 환경 설정
cp .env.example .env
# .env 파일에 OPENROUTER_API_KEY 입력

# 3. 웹 서버 실행
npm run web

# 4. 브라우저에서 열기
# http://localhost:3000
```

> 📖 **자세한 설치 가이드**: [SETUP.md](./SETUP.md) (비개발자용 상세 설명)

---

## 핵심 가치

1. **Logical:** 유진 슈워츠의 5단계 인식 수준에 맞춘 타겟별 설득 논리 자동 수립
2. **Visual:** 제품의 디테일을 보존하며, 맥락에 맞는 배경 합성
3. **Editable:** 한글 텍스트는 별도 레이어로 제공하여 수정 용이성 극대화

---

## AI 모델 구성 (2026년 1월 기준 최신)

| 역할 | 모델 | OpenRouter ID | 특징 |
|-----|------|---------------|------|
| **Brain** | Claude Opus 4.5 | `anthropic/claude-opus-4.5` | 최고 성능 전략/카피 |
| **Vision** | Gemini 3 Pro | `google/gemini-3-pro-preview` | 멀티모달 분석 리더 |
| **Visual** | Nano Banana Pro | `google/gemini-3-pro-image-preview` | 텍스트 94% 정확도 |
| **Critic** | Gemini 3 Flash | `google/gemini-3-flash-preview` | 빠른 논리 검증 |

---

## 사용법

### 웹 UI (추천)

```bash
npm run web
```

브라우저에서 `http://localhost:3000` 접속 → 폼 작성 → 버튼 클릭 → 12개 배너 생성!

### CLI

```bash
npm run generate
# 또는
npx tsx src/index.ts "타겟" "제품명" "특징" [이미지URL]
```

---

## 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                        웹 브라우저                          │
│   ┌─────────────────────────────────────────────────────┐   │
│   │  입력 폼: 타겟, 제품명, 특징, 이미지 URL            │   │
│   └─────────────────────────────────────────────────────┘   │
└───────────────────────────┬─────────────────────────────────┘
                            │ POST /api/generate
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                     OnAir 파이프라인                        │
│                                                             │
│  ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐     │
│  │ Vision  │ → │  Brain  │ → │ Critic  │ → │ Visual  │     │
│  │ Gemini  │   │ Claude  │   │ Gemini  │   │  Nano   │     │
│  │ 3 Pro   │   │ Opus4.5 │   │ 3 Flash │   │ Banana  │     │
│  └─────────┘   └─────────┘   └─────────┘   └─────────┘     │
│       │             │             │             │           │
│       ▼             ▼             ▼             ▼           │
│   색상/재질      12개 전략     논리 검증    배경 이미지     │
│   분석 JSON     카피/프롬프트   필터링       생성           │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    결과: 12-Grid 배너                       │
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐                           │
│  │ L1  │ │ L1  │ │ L2  │ │ L2  │  ... (12개)               │
│  └─────┘ └─────┘ └─────┘ └─────┘                           │
│  + 메인 카피, 서브 카피, 전략 설명                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 12-Grid 전략 배분

| 인식 수준 | 개수 | 특징 | 예시 카피 |
|----------|-----|------|----------|
| Level 1 (Unaware) | 2개 | 증상/상황 공감 | "목이 뻐근하신가요?" |
| Level 2 (Problem Aware) | 2개 | 문제 정의 | "그거 거북목 초기입니다" |
| Level 3 (Solution Aware) | 3개 | 해결책 제시 | "도수치료 대신 이 베개" |
| Level 4 (Product Aware) | 3개 | 차별점 강조 | "특허받은 C커브 기술" |
| Level 5 (Most Aware) | 2개 | 혜택/행동 유도 | "오늘만 50% 할인" |

---

## 환경변수

```bash
# 필수
OPENROUTER_API_KEY=sk-or-v1-xxxxx

# 선택 (Supabase 연동 시)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=xxxxx

# 선택 (Figma 연동 시)
FIGMA_ACCESS_TOKEN=xxxxx
FIGMA_TEMPLATE_FILE_KEY=xxxxx
```

---

## 개발

```bash
# 웹 서버 (개발 모드)
npm run dev

# 빌드
npm run build

# CLI 생성
npm run generate
```

---

## 한글 텍스트 처리

**Q: 배너 이미지에 한글이 들어가나요?**

A: 아니요. AI 이미지 생성 모델들은 아직 한글을 제대로 렌더링하지 못합니다. 따라서:

1. **이미지**: 배경만 생성 (텍스트 없음)
2. **카피**: 별도로 제공 (복사해서 사용)
3. **완성**: Figma나 Canva에서 이미지 + 한글 카피 조합

이 방식의 장점:
- 한글 100% 완벽
- 폰트, 크기, 색상 자유롭게 변경 가능
- 디자이너에게 넘기기도 편함

---

## 파일 구조

```
src/
├── server.ts           # 웹 서버 (UI + API)
├── index.ts            # 메인 파이프라인
├── types/
│   └── index.ts        # 타입 정의
└── lib/
    ├── ai_engine.ts    # Vision + Strategy + Critic
    ├── visual_generator.ts  # Nano Banana Pro 이미지 생성
    ├── figma_assembler.ts   # Figma API 연동
    └── supabase.ts     # DB 클라이언트
```

---

## 기존 Research Automation

iOS Shortcuts 리서치 자동화는 `scripts/research.py`를 참조하세요.

---

## Sources

- [Claude Opus 4.5 on OpenRouter](https://openrouter.ai/anthropic/claude-opus-4.5)
- [Nano Banana Pro (Gemini 3 Pro Image)](https://openrouter.ai/google/gemini-3-pro-image-preview)
- [Top LLMs January 2026](https://www.shakudo.io/blog/top-9-large-language-models)
