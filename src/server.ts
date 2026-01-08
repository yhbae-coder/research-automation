/**
 * OnAir - 웹 서버
 * 브라우저에서 배너 생성을 쉽게 할 수 있는 웹 인터페이스
 */

import 'dotenv/config';
import http from 'http';
import { URL } from 'url';
import { runPipeline, type PipelineResult } from './index.js';
import type { UserInput } from './types/index.js';

const PORT = process.env.PORT || 3000;

// 진행 중인 작업 저장
const jobs = new Map<string, {
  status: 'processing' | 'completed' | 'failed';
  result?: PipelineResult;
  error?: string;
  progress?: string;
}>();

// HTML 템플릿
const HTML_PAGE = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OnAir - AI 광고 배너 생성기</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 40px 20px;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    h1 {
      color: white;
      text-align: center;
      font-size: 2.5rem;
      margin-bottom: 10px;
    }
    .subtitle {
      color: rgba(255,255,255,0.8);
      text-align: center;
      margin-bottom: 40px;
    }
    .card {
      background: white;
      border-radius: 20px;
      padding: 40px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .form-group {
      margin-bottom: 24px;
    }
    label {
      display: block;
      font-weight: 600;
      margin-bottom: 8px;
      color: #333;
    }
    .hint {
      font-size: 0.85rem;
      color: #666;
      margin-bottom: 8px;
    }
    input, textarea {
      width: 100%;
      padding: 14px 16px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      font-size: 16px;
      transition: border-color 0.2s;
    }
    input:focus, textarea:focus {
      outline: none;
      border-color: #667eea;
    }
    textarea {
      resize: vertical;
      min-height: 100px;
    }
    button {
      width: 100%;
      padding: 18px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 18px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    button:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
    }
    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .loading {
      display: none;
      text-align: center;
      padding: 60px 20px;
    }
    .loading.show {
      display: block;
    }
    .spinner {
      width: 60px;
      height: 60px;
      border: 4px solid #e0e0e0;
      border-top-color: #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 20px;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .loading-text {
      font-size: 1.2rem;
      color: #333;
    }
    .loading-step {
      color: #666;
      margin-top: 10px;
    }

    /* 결과 그리드 */
    .results {
      display: none;
    }
    .results.show {
      display: block;
    }
    .results-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
    }
    .results-title {
      font-size: 1.5rem;
      color: #333;
    }
    .btn-new {
      padding: 12px 24px;
      background: #f0f0f0;
      color: #333;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 500;
    }
    .btn-new:hover {
      background: #e0e0e0;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 24px;
    }
    .banner-card {
      background: #f8f9fa;
      border-radius: 12px;
      overflow: hidden;
      transition: transform 0.2s, box-shadow 0.2s;
      cursor: pointer;
    }
    .banner-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 10px 30px rgba(0,0,0,0.1);
    }
    .banner-image {
      width: 100%;
      aspect-ratio: 1200/628;
      object-fit: cover;
      background: #ddd;
    }
    .banner-info {
      padding: 16px;
    }
    .banner-level {
      display: inline-block;
      padding: 4px 10px;
      background: #667eea;
      color: white;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 600;
      margin-bottom: 8px;
    }
    .banner-trigger {
      display: inline-block;
      padding: 4px 10px;
      background: #e8f5e9;
      color: #2e7d32;
      border-radius: 20px;
      font-size: 0.75rem;
      margin-left: 6px;
    }
    .banner-copy {
      font-size: 1.1rem;
      font-weight: 600;
      color: #333;
      margin: 8px 0 4px;
    }
    .banner-subcopy {
      font-size: 0.9rem;
      color: #666;
    }

    /* 모달 */
    .modal {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.8);
      z-index: 1000;
      padding: 40px;
      overflow-y: auto;
    }
    .modal.show {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .modal-content {
      background: white;
      border-radius: 20px;
      max-width: 800px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
    }
    .modal-header {
      padding: 24px;
      border-bottom: 1px solid #eee;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .modal-close {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #999;
      width: auto;
      padding: 8px;
    }
    .modal-body {
      padding: 24px;
    }
    .modal-image {
      width: 100%;
      border-radius: 12px;
      margin-bottom: 20px;
    }
    .detail-section {
      margin-bottom: 20px;
    }
    .detail-label {
      font-size: 0.85rem;
      color: #999;
      margin-bottom: 4px;
    }
    .detail-value {
      font-size: 1rem;
      color: #333;
    }
    .btn-download {
      display: inline-block;
      padding: 12px 24px;
      background: #667eea;
      color: white;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 500;
      margin-right: 10px;
    }
    .btn-download:hover {
      background: #5a6fd6;
    }

    /* 에러 */
    .error {
      display: none;
      padding: 20px;
      background: #ffebee;
      border-radius: 10px;
      color: #c62828;
      margin-top: 20px;
    }
    .error.show {
      display: block;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎬 OnAir</h1>
    <p class="subtitle">AI 퍼포먼스 크리에이티브 디렉터 - 12종 광고 배너 자동 생성</p>

    <div class="card">
      <!-- 입력 폼 -->
      <form id="inputForm">
        <div class="form-group">
          <label for="target">👤 타겟 고객</label>
          <p class="hint">누구에게 팔 것인가요? 구체적일수록 좋아요.</p>
          <textarea id="target" placeholder="예: 30대 직장인, 재택근무로 인한 거북목과 어깨 통증에 시달리는 사람" required></textarea>
        </div>

        <div class="form-group">
          <label for="productName">📦 제품명</label>
          <input type="text" id="productName" placeholder="예: 에르고 넥 베개" required>
        </div>

        <div class="form-group">
          <label for="features">✨ 주요 특징</label>
          <p class="hint">제품의 핵심 장점을 적어주세요.</p>
          <textarea id="features" placeholder="예: 특허받은 C커브 디자인, 메모리폼 소재, 수면 중 자연스러운 목 교정" required></textarea>
        </div>

        <div class="form-group">
          <label for="imageUrl">🖼️ 제품 이미지 URL (선택)</label>
          <p class="hint">제품 사진 URL이 있으면 더 정확한 배너를 만들어요.</p>
          <input type="url" id="imageUrl" placeholder="https://example.com/product.jpg">
        </div>

        <button type="submit" id="submitBtn">🚀 배너 12종 생성하기</button>

        <div class="error" id="error"></div>
      </form>

      <!-- 로딩 -->
      <div class="loading" id="loading">
        <div class="spinner"></div>
        <p class="loading-text">배너를 생성하고 있어요...</p>
        <p class="loading-step" id="loadingStep">AI가 제품을 분석 중입니다</p>
      </div>

      <!-- 결과 -->
      <div class="results" id="results">
        <div class="results-header">
          <h2 class="results-title">🎉 생성 완료! 12개 배너</h2>
          <button class="btn-new" onclick="resetForm()">+ 새로 만들기</button>
        </div>
        <div class="grid" id="grid"></div>
      </div>
    </div>
  </div>

  <!-- 상세 모달 -->
  <div class="modal" id="modal">
    <div class="modal-content">
      <div class="modal-header">
        <h3 id="modalTitle">배너 상세</h3>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body" id="modalBody"></div>
    </div>
  </div>

  <script>
    const form = document.getElementById('inputForm');
    const loading = document.getElementById('loading');
    const results = document.getElementById('results');
    const grid = document.getElementById('grid');
    const error = document.getElementById('error');
    const modal = document.getElementById('modal');
    const loadingStep = document.getElementById('loadingStep');

    let currentStrategies = [];

    const loadingSteps = [
      '🔍 AI가 제품을 분석 중입니다...',
      '🧠 행동경제학 기반 전략을 수립 중입니다...',
      '✍️ 12가지 카피를 작성 중입니다...',
      '🎨 배너 이미지를 생성 중입니다...',
      '✅ 마무리 중입니다...'
    ];

    let stepIndex = 0;
    let stepInterval;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const data = {
        target: document.getElementById('target').value,
        productName: document.getElementById('productName').value,
        productFeatures: document.getElementById('features').value,
        imageUrl: document.getElementById('imageUrl').value || undefined
      };

      // UI 상태 변경
      form.style.display = 'none';
      loading.classList.add('show');
      error.classList.remove('show');
      results.classList.remove('show');

      // 로딩 단계 애니메이션
      stepIndex = 0;
      loadingStep.textContent = loadingSteps[0];
      stepInterval = setInterval(() => {
        stepIndex = (stepIndex + 1) % loadingSteps.length;
        loadingStep.textContent = loadingSteps[stepIndex];
      }, 8000);

      try {
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });

        const result = await response.json();

        clearInterval(stepInterval);
        loading.classList.remove('show');

        if (result.success) {
          currentStrategies = result.strategies;
          renderResults(result.strategies);
          results.classList.add('show');
        } else {
          throw new Error(result.error || '생성에 실패했습니다.');
        }
      } catch (err) {
        clearInterval(stepInterval);
        loading.classList.remove('show');
        form.style.display = 'block';
        error.textContent = '❌ ' + err.message;
        error.classList.add('show');
      }
    });

    function renderResults(strategies) {
      grid.innerHTML = strategies.map((s, i) => \`
        <div class="banner-card" onclick="showDetail(\${i})">
          <img class="banner-image" src="\${s.generatedImageUrl || 'https://via.placeholder.com/600x314/667eea/ffffff?text=Banner+\${i+1}'}" alt="배너 \${i+1}">
          <div class="banner-info">
            <span class="banner-level">Level \${s.awarenessLevel}</span>
            <span class="banner-trigger">\${s.psychTrigger}</span>
            <p class="banner-copy">\${s.mainCopy}</p>
            <p class="banner-subcopy">\${s.subCopy}</p>
          </div>
        </div>
      \`).join('');
    }

    function showDetail(index) {
      const s = currentStrategies[index];
      document.getElementById('modalTitle').textContent = \`배너 #\${index + 1} 상세\`;
      document.getElementById('modalBody').innerHTML = \`
        <img class="modal-image" src="\${s.generatedImageUrl || 'https://via.placeholder.com/800x418/667eea/ffffff?text=Banner'}" alt="배너">

        <div class="detail-section">
          <p class="detail-label">인식 수준</p>
          <p class="detail-value">Level \${s.awarenessLevel} - \${getLevelName(s.awarenessLevel)}</p>
        </div>

        <div class="detail-section">
          <p class="detail-label">심리 트리거</p>
          <p class="detail-value">\${s.psychTrigger}</p>
        </div>

        <div class="detail-section">
          <p class="detail-label">메인 카피</p>
          <p class="detail-value" style="font-size:1.3rem;font-weight:600;">\${s.mainCopy}</p>
        </div>

        <div class="detail-section">
          <p class="detail-label">서브 카피</p>
          <p class="detail-value">\${s.subCopy}</p>
        </div>

        <div class="detail-section">
          <p class="detail-label">💡 이 전략이 효과적인 이유</p>
          <p class="detail-value">\${s.whyItWorks}</p>
        </div>

        <div style="margin-top:24px;">
          \${s.generatedImageUrl ? \`<a href="\${s.generatedImageUrl}" download="banner-\${index+1}.jpg" class="btn-download">📥 이미지 다운로드</a>\` : ''}
        </div>
      \`;
      modal.classList.add('show');
    }

    function getLevelName(level) {
      const names = {
        1: 'Unaware (증상 공감)',
        2: 'Problem Aware (문제 정의)',
        3: 'Solution Aware (해결책 제시)',
        4: 'Product Aware (차별점 강조)',
        5: 'Most Aware (혜택/행동 유도)'
      };
      return names[level] || '';
    }

    function closeModal() {
      modal.classList.remove('show');
    }

    function resetForm() {
      results.classList.remove('show');
      form.style.display = 'block';
      form.reset();
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  </script>
</body>
</html>`;

// JSON 파싱 헬퍼
async function parseBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

// 서버 생성
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  // CORS 헤더
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 메인 페이지
  if (url.pathname === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML_PAGE);
    return;
  }

  // API: 배너 생성
  if (url.pathname === '/api/generate' && req.method === 'POST') {
    try {
      const body = await parseBody(req) as UserInput;

      console.log('\n📥 새 생성 요청:', body.productName);

      const result = await runPipeline(body);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: result.success,
        strategies: result.strategies,
        timing: result.timing,
        error: result.error,
      }));
    } catch (error) {
      console.error('API 에러:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : '알 수 없는 오류',
      }));
    }
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

// 서버 시작
server.listen(PORT, () => {
  console.log('\n' + '='.repeat(50));
  console.log('🎬 OnAir 웹 서버가 시작되었습니다!');
  console.log('='.repeat(50));
  console.log(`\n🌐 브라우저에서 열기: http://localhost:${PORT}`);
  console.log('\n💡 종료하려면 Ctrl+C를 누르세요.\n');
});
