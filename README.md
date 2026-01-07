# Research Automation

iOS Shortcuts에서 버튼 하나로 리서치를 트리거하고, 결과를 노션에 자동 저장합니다.

## 아키텍처

```
iOS Shortcuts → GitHub API → GitHub Actions → Tavily 검색 → OpenRouter 분석 → 노션 저장
```

## 사용법

### GitHub Actions에서 직접 실행
1. Actions 탭 → Research Automation → Run workflow
2. 토픽 입력 후 실행

### iOS Shortcuts에서 실행
1. Shortcuts 앱에서 "리서치" Shortcut 실행
2. 토픽 입력
3. 자동으로 GitHub Actions 트리거 → 노션에 저장

## 설정

### 필요한 Secrets
- `TAVILY_API_KEY`: Tavily 검색 API 키
- `OPENROUTER_API_KEY`: OpenRouter API 키
- `NOTION_API_KEY`: Notion API 키
