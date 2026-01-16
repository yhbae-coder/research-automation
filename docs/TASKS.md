# Task Breakdown: CSE 기반 자가진화 리서치 시스템

> PRD 문서: [PRD.md](./PRD.md)

## 전체 구조

```
Phase 0: 기반 구조 설계
Phase 1: Diversified Planning Initialization (다관점 초기화)
Phase 2: Genetic Evolution (유전적 진화)
Phase 3: Hierarchical Evolution Memory (계층적 메모리)
Phase 4: 통합 및 최적화
```

---

## Phase 0: 기반 구조 설계

### Task 0.1: 프로젝트 구조 리팩토링
**설명**: 단일 스크립트 구조를 모듈화된 패키지 구조로 전환

**작업 내용**:
```
research-automation/
├── src/
│   ├── __init__.py
│   ├── main.py                    # 진입점
│   ├── config.py                  # 설정 관리
│   ├── core/
│   │   ├── __init__.py
│   │   ├── types.py              # 공통 타입 정의
│   │   └── exceptions.py         # 커스텀 예외
│   ├── initialization/           # Phase 1
│   │   ├── __init__.py
│   │   ├── lenses.py             # 관점 클래스들
│   │   └── planner.py            # 다관점 계획 생성
│   ├── evolution/                # Phase 2
│   │   ├── __init__.py
│   │   ├── evaluator.py          # 품질 평가
│   │   ├── mutation.py           # 변이 연산
│   │   └── crossover.py          # 교배 연산
│   ├── memory/                   # Phase 3
│   │   ├── __init__.py
│   │   ├── local_memory.py       # 세션 내 메모리
│   │   └── global_memory.py      # 세션 간 메모리
│   ├── search/
│   │   ├── __init__.py
│   │   └── tavily_client.py      # 검색 클라이언트
│   ├── analysis/
│   │   ├── __init__.py
│   │   └── llm_analyzer.py       # LLM 분석
│   └── output/
│       ├── __init__.py
│       └── notion_client.py      # 노션 저장
├── tests/
│   └── ...
├── data/
│   └── global_memory.json        # 글로벌 메모리 저장소
└── scripts/
    └── research.py               # 기존 스크립트 (호환성)
```

**완료 조건**:
- [ ] 디렉토리 구조 생성
- [ ] 기존 코드 모듈로 분리
- [ ] 기존 스크립트가 동일하게 동작 확인

---

### Task 0.2: 핵심 타입 정의
**설명**: 시스템 전체에서 사용할 데이터 타입 정의

**작업 내용**:
```python
# src/core/types.py
from dataclasses import dataclass, field
from enum import Enum
from typing import Optional

class LensType(Enum):
    ACADEMIC = "academic"
    PRACTICAL = "practical"
    CRITICAL = "critical"
    TREND = "trend"
    COMPARATIVE = "comparative"

@dataclass
class SearchQuery:
    query: str
    lens: LensType
    metadata: dict = field(default_factory=dict)

@dataclass
class SearchResult:
    title: str
    url: str
    content: str
    score: float
    source_date: Optional[str] = None

@dataclass
class ResearchPlan:
    topic: str
    lens: LensType
    queries: list[SearchQuery]
    priority: int = 0

@dataclass
class QualityScore:
    coverage: float      # 0-1
    depth: float         # 0-1
    freshness: float     # 0-1
    diversity: float     # 0-1
    credibility: float   # 0-1

    @property
    def overall(self) -> float:
        return (
            self.coverage * 0.25 +
            self.depth * 0.25 +
            self.freshness * 0.2 +
            self.diversity * 0.15 +
            self.credibility * 0.15
        )

@dataclass
class EvolutionStep:
    iteration: int
    operation: str  # "mutation" | "crossover"
    input_score: QualityScore
    output_score: QualityScore
    changes_made: list[str]

@dataclass
class ResearchResult:
    topic: str
    report: str
    sources: list[SearchResult]
    quality_score: QualityScore
    evolution_trace: list[EvolutionStep]
    metadata: dict = field(default_factory=dict)
```

**완료 조건**:
- [ ] 모든 타입 정의 완료
- [ ] 타입 힌트 추가
- [ ] docstring 작성

---

## Phase 1: Diversified Planning Initialization

### Task 1.1: Lens 클래스 구현
**설명**: 각 관점별 검색 전략을 정의하는 Lens 클래스 구현

**작업 내용**:
```python
# src/initialization/lenses.py
from abc import ABC, abstractmethod

class BaseLens(ABC):
    """관점 기반 검색 전략 추상 클래스"""

    @property
    @abstractmethod
    def lens_type(self) -> LensType:
        pass

    @abstractmethod
    def generate_queries(self, topic: str) -> list[SearchQuery]:
        """토픽에 대한 검색 쿼리 생성"""
        pass

    @abstractmethod
    def get_analysis_prompt(self, topic: str, results: list) -> str:
        """분석을 위한 LLM 프롬프트 생성"""
        pass

class AcademicLens(BaseLens):
    """학술적 관점 - 연구, 이론, 논문 중심"""

    @property
    def lens_type(self) -> LensType:
        return LensType.ACADEMIC

    def generate_queries(self, topic: str) -> list[SearchQuery]:
        templates = [
            f'"{topic}" research paper findings',
            f'"{topic}" systematic review meta-analysis',
            f'"{topic}" theoretical framework',
        ]
        return [SearchQuery(q, self.lens_type) for q in templates]

    def get_analysis_prompt(self, topic: str, results: list) -> str:
        return f"""학술적 관점에서 '{topic}'에 대해 분석해주세요.
        - 주요 연구 결과와 이론적 배경
        - 학계에서의 합의점과 논쟁점
        - 연구 방법론과 한계점
        """

class PracticalLens(BaseLens):
    """실용적 관점 - 적용, 튜토리얼, 사용법 중심"""
    ...

class CriticalLens(BaseLens):
    """비판적 관점 - 한계, 문제점, 대안 중심"""
    ...

class TrendLens(BaseLens):
    """트렌드 관점 - 최신 동향, 뉴스, 업데이트 중심"""
    ...

class ComparativeLens(BaseLens):
    """비교 관점 - 대안과의 비교, 장단점 분석"""
    ...
```

**완료 조건**:
- [ ] 5개 Lens 클래스 구현 완료
- [ ] 각 Lens별 3-5개 쿼리 템플릿 정의
- [ ] 각 Lens별 분석 프롬프트 정의
- [ ] 단위 테스트 작성

---

### Task 1.2: Planner 구현
**설명**: 다관점 리서치 계획 생성기 구현

**작업 내용**:
```python
# src/initialization/planner.py

class DiversifiedPlanner:
    """다관점 리서치 계획 생성기"""

    def __init__(self, lenses: list[BaseLens] = None):
        self.lenses = lenses or [
            AcademicLens(),
            PracticalLens(),
            CriticalLens(),
            TrendLens(),
            ComparativeLens(),
        ]

    def create_plans(
        self,
        topic: str,
        active_lenses: list[LensType] = None
    ) -> list[ResearchPlan]:
        """
        토픽에 대한 다관점 리서치 계획 생성

        Args:
            topic: 리서치 토픽
            active_lenses: 사용할 관점 목록 (기본: 전체)

        Returns:
            각 관점별 ResearchPlan 목록
        """
        pass

    def prioritize_plans(
        self,
        plans: list[ResearchPlan],
        global_memory: GlobalMemory
    ) -> list[ResearchPlan]:
        """글로벌 메모리 기반 계획 우선순위 조정"""
        pass
```

**완료 조건**:
- [ ] DiversifiedPlanner 클래스 구현
- [ ] 관점 선택 기능 구현
- [ ] 글로벌 메모리 기반 우선순위 조정 구현
- [ ] 단위 테스트 작성

---

### Task 1.3: 병렬 검색 엔진 구현
**설명**: 다관점 쿼리를 병렬로 실행하는 검색 엔진

**작업 내용**:
```python
# src/search/tavily_client.py
import asyncio
from concurrent.futures import ThreadPoolExecutor

class ParallelSearchEngine:
    """병렬 검색 엔진"""

    def __init__(self, api_key: str, max_workers: int = 5):
        self.api_key = api_key
        self.max_workers = max_workers

    async def search_parallel(
        self,
        queries: list[SearchQuery]
    ) -> dict[LensType, list[SearchResult]]:
        """
        여러 쿼리를 병렬로 실행

        Returns:
            관점별 검색 결과 딕셔너리
        """
        pass

    def search_single(self, query: SearchQuery) -> list[SearchResult]:
        """단일 쿼리 검색"""
        pass

    def deduplicate_results(
        self,
        results: dict[LensType, list[SearchResult]]
    ) -> dict[LensType, list[SearchResult]]:
        """URL 기준 중복 결과 제거"""
        pass
```

**완료 조건**:
- [ ] 비동기 병렬 검색 구현
- [ ] 결과 중복 제거 구현
- [ ] 에러 핸들링 및 재시도 로직
- [ ] 검색 결과 캐싱 (옵션)

---

## Phase 2: Genetic Evolution

### Task 2.1: 품질 평가기 (Evaluator) 구현
**설명**: 리서치 결과의 품질을 다차원으로 평가

**작업 내용**:
```python
# src/evolution/evaluator.py

class ResearchEvaluator:
    """리서치 결과 품질 평가기"""

    def __init__(self, llm_client):
        self.llm_client = llm_client

    def evaluate(
        self,
        topic: str,
        results: dict[LensType, list[SearchResult]],
        report: str
    ) -> QualityScore:
        """
        리서치 결과 종합 품질 평가

        평가 항목:
        - coverage: 토픽 핵심 측면 커버리지
        - depth: 각 측면의 분석 깊이
        - freshness: 정보의 최신성
        - diversity: 관점/출처 다양성
        - credibility: 출처 신뢰도
        """
        pass

    def identify_gaps(
        self,
        topic: str,
        results: dict[LensType, list[SearchResult]],
        score: QualityScore
    ) -> list[str]:
        """
        부족한 영역 식별

        Returns:
            보완이 필요한 영역 목록
        """
        pass

    def _evaluate_coverage(self, topic: str, results: dict) -> float:
        """LLM 기반 커버리지 평가"""
        pass

    def _evaluate_freshness(self, results: dict) -> float:
        """출처 날짜 기반 최신성 평가"""
        pass

    def _evaluate_credibility(self, results: dict) -> float:
        """도메인 기반 신뢰도 평가"""
        pass
```

**완료 조건**:
- [ ] 5가지 평가 지표 구현
- [ ] LLM 기반 평가 프롬프트 최적화
- [ ] Gap 식별 로직 구현
- [ ] 평가 결과 캐싱

---

### Task 2.2: Mutation 연산 구현
**설명**: 부족한 영역을 보완하는 변이 연산

**작업 내용**:
```python
# src/evolution/mutation.py

class MutationOperator:
    """피드백 기반 변이 연산자"""

    def __init__(self, planner: DiversifiedPlanner, search_engine: ParallelSearchEngine):
        self.planner = planner
        self.search_engine = search_engine

    def mutate(
        self,
        topic: str,
        current_results: dict[LensType, list[SearchResult]],
        gaps: list[str],
        local_memory: LocalMemory
    ) -> dict[LensType, list[SearchResult]]:
        """
        Gap 기반 추가 검색으로 결과 보완

        Args:
            topic: 리서치 토픽
            current_results: 현재 검색 결과
            gaps: 식별된 부족 영역
            local_memory: 로컬 메모리 (실패 쿼리 회피용)

        Returns:
            보완된 검색 결과
        """
        pass

    def _generate_gap_queries(
        self,
        topic: str,
        gap: str,
        local_memory: LocalMemory
    ) -> list[SearchQuery]:
        """Gap을 보완할 검색 쿼리 생성"""
        pass

    def _merge_results(
        self,
        original: dict[LensType, list[SearchResult]],
        additional: dict[LensType, list[SearchResult]]
    ) -> dict[LensType, list[SearchResult]]:
        """결과 병합 및 중복 제거"""
        pass
```

**완료 조건**:
- [ ] Gap 기반 쿼리 생성 구현
- [ ] 로컬 메모리 활용 (실패 쿼리 회피)
- [ ] 결과 병합 로직 구현
- [ ] 변이 효과 검증 테스트

---

### Task 2.3: Crossover 연산 구현
**설명**: 여러 관점의 결과를 통합하는 교배 연산

**작업 내용**:
```python
# src/evolution/crossover.py

class CrossoverOperator:
    """관점 통합 교배 연산자"""

    def __init__(self, llm_client):
        self.llm_client = llm_client

    def crossover(
        self,
        topic: str,
        results: dict[LensType, list[SearchResult]],
        lens_reports: dict[LensType, str]
    ) -> str:
        """
        여러 관점의 리서치 결과를 통합 리포트로 합성

        Args:
            topic: 리서치 토픽
            results: 관점별 검색 결과
            lens_reports: 관점별 분석 리포트

        Returns:
            통합 리포트
        """
        pass

    def _extract_key_insights(
        self,
        lens_type: LensType,
        report: str
    ) -> list[str]:
        """각 관점에서 핵심 인사이트 추출"""
        pass

    def _synthesize_report(
        self,
        topic: str,
        insights: dict[LensType, list[str]],
        results: dict[LensType, list[SearchResult]]
    ) -> str:
        """인사이트 통합 리포트 생성"""
        pass

    def _resolve_conflicts(
        self,
        insights: dict[LensType, list[str]]
    ) -> dict[LensType, list[str]]:
        """관점 간 충돌 해결"""
        pass
```

**완료 조건**:
- [ ] 핵심 인사이트 추출 구현
- [ ] 관점 간 충돌 해결 로직
- [ ] 통합 리포트 템플릿 설계
- [ ] 교배 품질 검증 테스트

---

### Task 2.4: 진화 컨트롤러 구현
**설명**: Mutation과 Crossover를 스케줄링하는 컨트롤러

**작업 내용**:
```python
# src/evolution/controller.py

class EvolutionController:
    """진화 과정 컨트롤러"""

    def __init__(
        self,
        evaluator: ResearchEvaluator,
        mutation_op: MutationOperator,
        crossover_op: CrossoverOperator,
        max_iterations: int = 5,
        quality_threshold: float = 0.8
    ):
        self.evaluator = evaluator
        self.mutation_op = mutation_op
        self.crossover_op = crossover_op
        self.max_iterations = max_iterations
        self.quality_threshold = quality_threshold
        self.evolution_trace: list[EvolutionStep] = []

    def evolve(
        self,
        topic: str,
        initial_results: dict[LensType, list[SearchResult]],
        local_memory: LocalMemory
    ) -> tuple[dict[LensType, list[SearchResult]], str, QualityScore]:
        """
        진화 루프 실행

        Schedule (논문 방식):
        - 홀수 iteration: Mutation
        - 짝수 iteration: Crossover

        조기 종료 조건:
        - quality_threshold 달성
        - max_iterations 도달
        - 품질 개선 정체 (2회 연속)
        """
        pass

    def _should_terminate(
        self,
        iteration: int,
        current_score: QualityScore,
        score_history: list[QualityScore]
    ) -> bool:
        """조기 종료 조건 확인"""
        pass
```

**완료 조건**:
- [ ] 진화 스케줄러 구현
- [ ] 조기 종료 로직 구현
- [ ] 진화 추적 로깅
- [ ] 통합 테스트

---

## Phase 3: Hierarchical Evolution Memory

### Task 3.1: Local Memory 구현
**설명**: 세션 내 리서치 컨텍스트 관리

**작업 내용**:
```python
# src/memory/local_memory.py

class LocalMemory:
    """세션 내 로컬 메모리"""

    def __init__(self):
        self.failed_queries: list[SearchQuery] = []
        self.low_quality_approaches: list[dict] = []
        self.discovered_facts: list[str] = []
        self.current_coverage: dict[str, bool] = {}

    def record_failed_query(self, query: SearchQuery, reason: str):
        """실패한 쿼리 기록"""
        pass

    def record_low_quality(self, approach: dict, score: float):
        """낮은 품질 접근법 기록"""
        pass

    def add_discovered_fact(self, fact: str):
        """발견한 사실 추가"""
        pass

    def is_query_blacklisted(self, query: SearchQuery) -> bool:
        """쿼리가 블랙리스트에 있는지 확인"""
        pass

    def get_context_summary(self) -> str:
        """현재 컨텍스트 요약 (LLM 프롬프트용)"""
        pass

    def clear(self):
        """메모리 초기화"""
        pass
```

**완료 조건**:
- [ ] 실패 쿼리 기록 및 확인
- [ ] 컨텍스트 요약 생성
- [ ] 메모리 효율적 관리

---

### Task 3.2: Global Memory 구현
**설명**: 세션 간 학습 패턴 저장 및 활용

**작업 내용**:
```python
# src/memory/global_memory.py
import json
from pathlib import Path

class GlobalMemory:
    """세션 간 글로벌 메모리"""

    def __init__(self, storage_path: Path = Path("data/global_memory.json")):
        self.storage_path = storage_path
        self.data = self._load()

    def _load(self) -> dict:
        """저장소에서 메모리 로드"""
        pass

    def save(self):
        """메모리를 저장소에 저장"""
        pass

    def record_success(
        self,
        topic_category: str,
        effective_lenses: list[LensType],
        effective_queries: list[str],
        final_score: QualityScore
    ):
        """성공적인 리서치 패턴 기록"""
        pass

    def get_recommended_lenses(self, topic: str) -> list[LensType]:
        """토픽 유사도 기반 추천 관점 반환"""
        pass

    def get_effective_templates(self, topic: str) -> list[str]:
        """효과적인 쿼리 템플릿 반환"""
        pass

    def get_statistics(self) -> dict:
        """메모리 통계 정보 반환"""
        pass
```

**데이터 스키마**:
```json
{
  "version": "1.0",
  "patterns": {
    "tech": {
      "sample_topics": ["React hooks", "Kubernetes", "LLM"],
      "lens_effectiveness": {
        "practical": 0.92,
        "trend": 0.88,
        "academic": 0.65
      },
      "effective_templates": [
        "{topic} tutorial 2026",
        "{topic} best practices"
      ],
      "avg_quality": 0.85,
      "count": 15
    }
  },
  "global_stats": {
    "total_researches": 50,
    "avg_iterations": 3.2,
    "avg_final_quality": 0.82
  }
}
```

**완료 조건**:
- [ ] JSON 저장/로드 구현
- [ ] 패턴 기록 및 업데이트
- [ ] 토픽 유사도 기반 추천
- [ ] 통계 집계 기능

---

### Task 3.3: 토픽 분류기 구현
**설명**: 토픽을 카테고리로 분류하여 글로벌 메모리 활용

**작업 내용**:
```python
# src/memory/topic_classifier.py

class TopicClassifier:
    """토픽 카테고리 분류기"""

    CATEGORIES = [
        "tech",
        "business",
        "science",
        "health",
        "finance",
        "general"
    ]

    def __init__(self, llm_client=None):
        self.llm_client = llm_client

    def classify(self, topic: str) -> str:
        """토픽을 카테고리로 분류"""
        pass

    def get_similar_topics(
        self,
        topic: str,
        memory: GlobalMemory,
        top_k: int = 3
    ) -> list[str]:
        """메모리에서 유사한 토픽 검색"""
        pass
```

**완료 조건**:
- [ ] LLM 기반 분류 구현
- [ ] 유사 토픽 검색 (임베딩 기반)
- [ ] 카테고리 매핑 정의

---

## Phase 4: 통합 및 최적화

### Task 4.1: 메인 시스템 통합
**설명**: 모든 컴포넌트를 통합한 EvolvedResearchSystem 구현

**작업 내용**:
```python
# src/main.py

class EvolvedResearchSystem:
    """CSE 기반 자가진화 리서치 시스템"""

    def __init__(self, config: Config):
        self.config = config
        self.planner = DiversifiedPlanner()
        self.search_engine = ParallelSearchEngine(config.tavily_api_key)
        self.evaluator = ResearchEvaluator(config.llm_client)
        self.mutation_op = MutationOperator(self.planner, self.search_engine)
        self.crossover_op = CrossoverOperator(config.llm_client)
        self.evolution_controller = EvolutionController(
            self.evaluator, self.mutation_op, self.crossover_op
        )
        self.global_memory = GlobalMemory()
        self.notion_client = NotionClient(config.notion_api_key)

    def research(
        self,
        topic: str,
        max_iterations: int = 5,
        quality_threshold: float = 0.8,
        lenses: list[LensType] = None
    ) -> ResearchResult:
        """메인 리서치 파이프라인"""
        pass

    def get_evolution_trace(self) -> list[EvolutionStep]:
        """진화 추적 정보 반환"""
        pass
```

**완료 조건**:
- [ ] 전체 파이프라인 통합
- [ ] 설정 기반 초기화
- [ ] 에러 핸들링 및 복구
- [ ] 통합 테스트

---

### Task 4.2: CLI 인터페이스 업데이트
**설명**: 새로운 기능을 지원하는 CLI 인터페이스

**작업 내용**:
```python
# scripts/research.py (업데이트)
import argparse

def main():
    parser = argparse.ArgumentParser(description="CSE 기반 리서치 자동화")
    parser.add_argument("topic", help="리서치 토픽")
    parser.add_argument("--max-iterations", type=int, default=5)
    parser.add_argument("--quality-threshold", type=float, default=0.8)
    parser.add_argument("--lenses", nargs="+", help="사용할 관점")
    parser.add_argument("--simple", action="store_true", help="기존 단순 모드")
    parser.add_argument("--verbose", action="store_true", help="상세 로깅")

    args = parser.parse_args()

    if args.simple:
        # 기존 단순 파이프라인 실행
        simple_research(args.topic)
    else:
        # CSE 기반 진화 파이프라인 실행
        evolved_research(args)
```

**완료 조건**:
- [ ] 새 CLI 옵션 추가
- [ ] 기존 모드 호환성 유지
- [ ] 상세 로깅 옵션

---

### Task 4.3: GitHub Actions 업데이트
**설명**: 새로운 시스템을 지원하는 워크플로우 업데이트

**작업 내용**:
```yaml
# .github/workflows/research.yml
name: Research Automation

on:
  workflow_dispatch:
    inputs:
      topic:
        description: 'Research topic'
        required: true
      mode:
        description: 'Research mode'
        default: 'evolved'
        type: choice
        options:
          - evolved
          - simple
      max_iterations:
        description: 'Max evolution iterations'
        default: '5'
      quality_threshold:
        description: 'Quality threshold (0-1)'
        default: '0.8'
```

**완료 조건**:
- [ ] 워크플로우 입력 파라미터 추가
- [ ] 모드 선택 지원
- [ ] 에러 알림 설정

---

### Task 4.4: 성능 최적화
**설명**: 응답 시간 및 비용 최적화

**최적화 항목**:
- [ ] 검색 결과 캐싱 (동일 쿼리 재사용)
- [ ] LLM 호출 배치 처리
- [ ] 조기 종료 조건 튜닝
- [ ] 병렬 처리 최적화

**목표**:
- 전체 실행 시간: 2분 이내
- API 비용: 기존 대비 최대 3x 이내

---

### Task 4.5: 노션 출력 포맷 개선
**설명**: 진화 과정을 포함한 리치 출력 포맷

**추가 출력 정보**:
- 사용된 관점 목록
- 진화 반복 횟수
- 최종 품질 스코어
- 각 관점별 핵심 인사이트

---

## 우선순위 및 의존성

```
Phase 0 (기반)
  ├── Task 0.1 (구조) ──┬── Task 0.2 (타입)
  │                     │
Phase 1 (초기화)        │
  ├── Task 1.1 (Lens) ──┼── Task 1.2 (Planner) ── Task 1.3 (검색)
  │                     │
Phase 2 (진화)          │
  ├── Task 2.1 (평가) ──┼── Task 2.2 (Mutation)
  │                     │   Task 2.3 (Crossover)
  │                     │        │
  │                     └── Task 2.4 (컨트롤러) ◄──┘
  │                              │
Phase 3 (메모리)                 │
  ├── Task 3.1 (Local) ─────────┤
  ├── Task 3.2 (Global) ────────┤
  └── Task 3.3 (분류기) ────────┤
                                │
Phase 4 (통합)                  │
  ├── Task 4.1 (통합) ◄─────────┘
  ├── Task 4.2 (CLI)
  ├── Task 4.3 (Actions)
  ├── Task 4.4 (최적화)
  └── Task 4.5 (출력)
```

## 체크리스트 요약

### MVP (Minimum Viable Product)
- [ ] Phase 0 완료
- [ ] Phase 1 완료 (다관점 초기화)
- [ ] Task 2.1 (평가기)
- [ ] Task 2.3 (Crossover - 통합 리포트)
- [ ] Task 4.1 (기본 통합)

### Full Version
- [ ] Phase 2 전체 (진화 루프)
- [ ] Phase 3 전체 (메모리 시스템)
- [ ] Phase 4 전체 (최적화 및 개선)
