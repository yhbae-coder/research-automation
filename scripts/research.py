#!/usr/bin/env python3
"""
iOS Shortcuts -> GitHub Actions 리서치 자동화 스크립트
Tavily 검색 -> OpenRouter 분석 -> 노션 저장
"""

import os
import sys
import json
import requests

# 환경변수
TAVILY_API_KEY = os.environ["TAVILY_API_KEY"]
OPENROUTER_API_KEY = os.environ["OPENROUTER_API_KEY"]
NOTION_API_KEY = os.environ["NOTION_API_KEY"]
NOTION_DB_ID = "2e119f5d-63b4-81b4-9931-ef2c36dce449"

def search_tavily(topic: str) -> list:
    """Tavily API로 웹 검색"""
    print(f"[1/3] Tavily 검색 중: {topic}")
    resp = requests.post(
        "https://api.tavily.com/search",
        json={
            "api_key": TAVILY_API_KEY,
            "query": topic,
            "max_results": 10,
            "search_depth": "advanced"
        }
    )
    resp.raise_for_status()
    results = resp.json().get("results", [])
    print(f"      {len(results)}개 결과 찾음")
    return results

def analyze_with_openrouter(topic: str, search_results: list) -> str:
    """OpenRouter API (Gemini 2.5 Flash)로 분석"""
    print("[2/3] OpenRouter 분석 중...")

    search_text = "\n".join([
        f"- {r.get('title', 'N/A')}: {r.get('content', '')[:300]}"
        for r in search_results
    ])

    prompt = f"""다음 검색 결과를 바탕으로 한국어로 리서치 리포트를 작성해주세요.

토픽: {topic}

검색 결과:
{search_text}

다음 형식으로 작성:
## 요약
[1-2문장]

## 주요 발견사항
- 항목1
- 항목2
...

## 상세 분석
[섹션별 분석]

## 참고 자료
1. [제목](URL)
"""

    resp = requests.post(
        "https://openrouter.ai/api/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {OPENROUTER_API_KEY}",
            "Content-Type": "application/json"
        },
        json={
            "model": "google/gemini-2.5-flash",
            "messages": [{"role": "user", "content": prompt}]
        }
    )
    resp.raise_for_status()
    report = resp.json()["choices"][0]["message"]["content"]
    print("      분석 완료")
    return report

def save_to_notion(topic: str, report: str, sources: list) -> str:
    """노션에 결과 저장"""
    print("[3/3] 노션에 저장 중...")

    # 요약 추출 (첫 200자)
    summary = report[:200].replace("\n", " ").strip()
    if len(report) > 200:
        summary += "..."

    # 노션 블록 생성
    children = []

    # 리포트 내용을 문단으로 분리
    paragraphs = report.split("\n\n")
    for para in paragraphs:
        if para.strip():
            # 2000자 제한 처리
            text = para.strip()[:2000]
            if text.startswith("## "):
                children.append({
                    "object": "block",
                    "type": "heading_2",
                    "heading_2": {
                        "rich_text": [{"type": "text", "text": {"content": text[3:]}}]
                    }
                })
            elif text.startswith("### "):
                children.append({
                    "object": "block",
                    "type": "heading_3",
                    "heading_3": {
                        "rich_text": [{"type": "text", "text": {"content": text[4:]}}]
                    }
                })
            elif text.startswith("- "):
                for line in text.split("\n"):
                    if line.startswith("- "):
                        children.append({
                            "object": "block",
                            "type": "bulleted_list_item",
                            "bulleted_list_item": {
                                "rich_text": [{"type": "text", "text": {"content": line[2:][:2000]}}]
                            }
                        })
            else:
                children.append({
                    "object": "block",
                    "type": "paragraph",
                    "paragraph": {
                        "rich_text": [{"type": "text", "text": {"content": text}}]
                    }
                })

    # 참고 자료 추가
    children.append({
        "object": "block",
        "type": "divider",
        "divider": {}
    })

    for source in sources[:5]:
        children.append({
            "object": "block",
            "type": "bookmark",
            "bookmark": {"url": source.get("url", "")}
        })

    payload = {
        "parent": {"database_id": NOTION_DB_ID},
        "properties": {
            "Title": {"title": [{"text": {"content": topic}}]},
            "Status": {"select": {"name": "completed"}},
            "Summary": {"rich_text": [{"text": {"content": summary}}]}
        },
        "children": children[:100]  # 노션 API 제한
    }

    resp = requests.post(
        "https://api.notion.com/v1/pages",
        headers={
            "Authorization": f"Bearer {NOTION_API_KEY}",
            "Notion-Version": "2022-06-28",
            "Content-Type": "application/json"
        },
        json=payload
    )
    resp.raise_for_status()
    page_url = resp.json().get("url", "")
    print(f"      저장 완료: {page_url}")
    return page_url

def main():
    if len(sys.argv) < 2:
        print("Usage: python research.py <topic>")
        sys.exit(1)

    topic = " ".join(sys.argv[1:])
    print(f"\n{'='*50}")
    print(f"리서치 시작: {topic}")
    print(f"{'='*50}\n")

    # 1. 웹 검색
    search_results = search_tavily(topic)

    # 2. LLM 분석
    report = analyze_with_openrouter(topic, search_results)

    # 3. 노션 저장
    page_url = save_to_notion(topic, report, search_results)

    print(f"\n{'='*50}")
    print(f"리서치 완료!")
    print(f"노션 페이지: {page_url}")
    print(f"{'='*50}\n")

if __name__ == "__main__":
    main()
