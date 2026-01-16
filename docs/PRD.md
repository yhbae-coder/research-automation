# PRD: CSE 기반 자가진화 리서치 자동화 시스템

> **참조 논문**: [Controlled Self-Evolution for Algorithmic Code Optimization](https://arxiv.org/abs/2601.07348) (arXiv:2601.07348)

## 1. 배경 및 문제 정의

### 1.1 현재 시스템의 한계

현재 리서치 자동화 시스템은 단순한 파이프라인으로 동작합니다:

```
검색 → 분석 → 저장 (단일 패스)
```

**문제점:**
1. **초기화 편향 (Initialization Bias)**: 단일 검색 쿼리로 인한 정보 편향
2. **피드백 부재**: 결과 품질에 대한 평가/개선 메커니즘 없음
3. **경험 미활용**: 이전 리서치 경험이 다음 리서치에 반영되지 않음

### 1.2 CSE 논문의 핵심 인사이트

CSE 프레임워크는 세 가지 핵심 요소로 이러한 문제를 해결합니다:

| CSE 구성요소 | 원래 목적 (코드 최적화) | 리서치 시스템 적용 |
|-------------|----------------------|------------------|
| Diversified Planning Initialization | 다양한 알고리즘 전략 생성 | 다관점 리서치 쿼리 생성 |
| Genetic Evolution | 피드백 기반 코드 변이/교배 | 리서치 결과 평가 및 진화 |
| Hierarchical Evolution Memory | 작업 간/내 경험 재활용 | 리서치 패턴 메모리 시스템 |

## 2. 제안 솔루션: Evolved Research System (ERS)

### 2.1 시스템 아키텍처

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Evolved Research System (ERS)                        │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Phase 1: Diversified Planning Initialization                    │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │   │
│  │  │Academic │ │Practical│ │Critical │ │Trend    │ │Compare  │   │   │
│  │  │Lens     │ │Lens     │ │Lens     │ │Lens     │ │Lens     │   │   │
│  │  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘   │   │
│  └───────┼──────────┼──────────┼──────────┼──────────┼──────────┘   │
│          └──────────┴──────────┼──────────┴──────────┘               │
│                                ▼                                      │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Phase 2: Genetic Evolution                                       │   │
│  │                                                                    │   │
│  │  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐      │   │
│  │  │  Mutation    │────▶│  Evaluation  │────▶│  Crossover   │      │   │
│  │  │  (Gap Fill)  │     │  (Scoring)   │     │  (Synthesis) │      │   │
│  │  └──────────────┘     └──────────────┘     └──────────────┘      │   │
│  │         ▲                                          │              │   │
│  │         └──────────────────────────────────────────┘              │   │
│  └───────────────────────────────────────────────────────────────────┘   │
│                                ▼                                      │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Phase 3: Hierarchical Evolution Memory                          │   │
│  │                                                                    │   │
│  │  ┌────────────────────┐    ┌────────────────────┐               │   │
│  │  │   Local Memory     │    │   Global Memory    │               │   │
│  │  │   (Session-level)  │    │   (Cross-session)  │               │   │
│  │  │                    │    │                    │               │   │
│  │  │ - Failed queries   │    │ - Topic templates  │               │   │
│  │  │ - Dead-end paths   │    │ - Effective lenses │               │   │
│  │  │ - Current context  │    │ - Quality patterns │               │   │
│  │  └────────────────────┘    └────────────────────┘               │   │
│  └───────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Phase 1: Diversified Planning Initialization (다관점 초기화)

**목표**: 단일 토픽에 대해 구조적으로 다른 5가지 관점의 리서치 전략 생성

| 관점 (Lens) | 설명 | 검색 쿼리 변형 예시 |
|------------|------|-------------------|
| **Academic** | 학술적, 이론적 관점 | `"{topic}" research paper findings` |
| **Practical** | 실용적, 적용 중심 관점 | `"how to use {topic}" tutorial guide` |
| **Critical** | 비판적, 한계점 분석 관점 | `"{topic}" problems limitations criticism` |
| **Trend** | 트렌드, 최신 동향 관점 | `"{topic}" 2026 latest news trends` |
| **Comparative** | 비교 분석 관점 | `"{topic}" vs alternatives comparison` |

**구현 방식**:
```python
def diversified_init(topic: str) -> list[ResearchPlan]:
    """다양한 관점으로 리서치 계획 초기화"""
    lenses = [
        AcademicLens(),
        PracticalLens(),
        CriticalLens(),
        TrendLens(),
        ComparativeLens()
    ]
    return [lens.generate_plan(topic) for lens in lenses]
```

### 2.3 Phase 2: Genetic Evolution (유전적 진화)

**목표**: 초기 리서치 결과를 평가하고 피드백 기반으로 개선

#### 2.3.1 Mutation (변이) - 부족한 영역 보완
- 초기 결과 평가 후 커버리지가 낮은 영역 식별
- 해당 영역에 대한 추가 검색 수행
- 기존 결과와 병합

#### 2.3.2 Evaluation (평가) - 품질 스코어링
```python
@dataclass
class ResearchQualityScore:
    coverage: float      # 주제 커버리지 (0-1)
    depth: float         # 분석 깊이 (0-1)
    freshness: float     # 정보 최신성 (0-1)
    diversity: float     # 관점 다양성 (0-1)
    credibility: float   # 출처 신뢰도 (0-1)
```

#### 2.3.3 Crossover (교배) - 관점 통합
- 여러 관점의 리서치 결과 중 고품질 요소 추출
- 상호 보완적인 인사이트 조합
- 통합 리포트 생성

**진화 스케줄** (논문 방식 적용):
```
Iteration 1: Mutation (학술 관점 보완)
Iteration 2: Crossover (학술 + 실용 통합)
Iteration 3: Mutation (비판적 관점 보완)
Iteration 4: Crossover (전체 통합)
...
최대 T=5 iterations (빠른 응답을 위해 제한)
```

### 2.4 Phase 3: Hierarchical Evolution Memory (계층적 메모리)

#### 2.4.1 Local Memory (세션 내 메모리)
- **용도**: 현재 리서치 세션 내 실패 패턴 기억
- **저장 내용**:
  - 결과가 없는 검색 쿼리
  - 낮은 품질 판정 받은 접근법
  - 현재 컨텍스트 (이미 발견한 정보)
- **활용**: 같은 실패 반복 방지

#### 2.4.2 Global Memory (세션 간 메모리)
- **용도**: 여러 리서치 세션에서 학습한 효과적인 패턴
- **저장 내용**:
  - 토픽 유형별 효과적인 검색 템플릿
  - 관점(Lens)별 성공률 통계
  - 고품질 리포트 구조 패턴
- **저장소**: 노션 데이터베이스 또는 로컬 JSON

```python
# Global Memory 구조 예시
{
    "effective_patterns": {
        "tech_topic": {
            "best_lenses": ["practical", "trend"],
            "query_templates": [
                "{topic} tutorial getting started",
                "{topic} 2026 updates features"
            ],
            "avg_quality_score": 0.85
        },
        "academic_topic": {
            "best_lenses": ["academic", "critical"],
            "query_templates": [
                "{topic} systematic review",
                "{topic} limitations future work"
            ],
            "avg_quality_score": 0.82
        }
    }
}
```

## 3. 핵심 기능 명세

### 3.1 기능 목록

| ID | 기능명 | 우선순위 | Phase |
|----|-------|---------|-------|
| F1 | 다관점 쿼리 생성기 | P0 | 1 |
| F2 | 병렬 검색 엔진 | P0 | 1 |
| F3 | 결과 품질 평가기 | P0 | 2 |
| F4 | Gap 분석 및 Mutation | P1 | 2 |
| F5 | 관점 통합 Crossover | P1 | 2 |
| F6 | 로컬 메모리 관리 | P2 | 3 |
| F7 | 글로벌 메모리 관리 | P2 | 3 |
| F8 | 진화 과정 시각화 | P3 | 3 |

### 3.2 API 인터페이스

```python
class EvolvedResearchSystem:
    """CSE 기반 자가진화 리서치 시스템"""

    def research(
        self,
        topic: str,
        max_iterations: int = 5,
        quality_threshold: float = 0.8,
        lenses: list[str] = None,  # 사용할 관점 지정 (기본: 전체)
    ) -> ResearchResult:
        """
        토픽에 대한 자가진화 리서치 수행

        Args:
            topic: 리서치 토픽
            max_iterations: 최대 진화 반복 횟수
            quality_threshold: 조기 종료를 위한 품질 임계값
            lenses: 사용할 관점 목록

        Returns:
            ResearchResult: 최종 리서치 결과
        """
        pass

    def get_evolution_trace(self) -> list[EvolutionStep]:
        """진화 과정 추적 정보 반환"""
        pass
```

## 4. 성공 지표 (Metrics)

| 지표 | 현재 | 목표 | 측정 방법 |
|-----|------|------|----------|
| 정보 커버리지 | 단일 관점 | 5개 관점 통합 | 관점 다양성 스코어 |
| 리포트 품질 | 미측정 | 0.8+ (5점 만점 4점) | LLM 자가평가 |
| 정보 최신성 | 랜덤 | 90%+ 1년 이내 | 출처 날짜 분석 |
| 중복 정보 비율 | 미측정 | 10% 이하 | 유사도 분석 |

## 5. 기술 스택

| 컴포넌트 | 기술 | 이유 |
|---------|-----|------|
| 검색 API | Tavily | 기존 사용, 안정성 |
| LLM | OpenRouter (Gemini 2.5 Flash) | 비용 효율성, 속도 |
| 메모리 저장 | Notion API + 로컬 JSON | 기존 인프라 활용 |
| 임베딩 (유사도) | OpenAI text-embedding-3-small | 비용 대비 성능 |
| 트리거 | iOS Shortcuts + GitHub Actions | 기존 인프라 |

## 6. 제약 사항 및 고려사항

### 6.1 제약 사항
- **API 비용**: 다관점 검색으로 API 호출 증가 (최대 5x)
- **응답 시간**: 진화 반복으로 인한 시간 증가 (목표: 2분 이내)
- **메모리 저장 한계**: 노션 API 제한 고려

### 6.2 비용 최적화 전략
- 병렬 검색으로 응답 시간 최소화
- 조기 종료 조건으로 불필요한 반복 방지
- 캐싱을 통한 중복 검색 방지

## 7. 참고 자료

- **논문**: [Controlled Self-Evolution for Algorithmic Code Optimization](https://arxiv.org/abs/2601.07348)
- **구현 참조**: [EvoControl GitHub Repository](https://github.com/QuantaAlpha/EvoControl)
