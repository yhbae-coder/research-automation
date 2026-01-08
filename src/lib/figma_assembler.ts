/**
 * OnAir - Figma Assembler
 * Figma API를 통한 배너 조립 및 내보내기
 *
 * - 템플릿 복제
 * - 이미지/텍스트 레이어 업데이트
 * - 12-Grid 레이아웃 구성
 */

import type { Strategy, FigmaExportResult } from '../types/index.js';

const FIGMA_API_BASE = 'https://api.figma.com/v1';

// ============================================
// Figma API 헬퍼
// ============================================
async function figmaRequest<T>(
  endpoint: string,
  options: {
    method?: string;
    body?: object;
  } = {}
): Promise<T> {
  const token = process.env.FIGMA_ACCESS_TOKEN;
  if (!token) {
    throw new Error('Missing FIGMA_ACCESS_TOKEN environment variable');
  }

  const response = await fetch(`${FIGMA_API_BASE}${endpoint}`, {
    method: options.method ?? 'GET',
    headers: {
      'X-Figma-Token': token,
      'Content-Type': 'application/json',
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Figma API error: ${response.status} - ${errorText}`);
  }

  return response.json() as T;
}

// ============================================
// Figma 파일 정보 조회
// ============================================
interface FigmaFile {
  name: string;
  document: FigmaNode;
  components: Record<string, FigmaComponent>;
}

interface FigmaNode {
  id: string;
  name: string;
  type: string;
  children?: FigmaNode[];
}

interface FigmaComponent {
  key: string;
  name: string;
  description: string;
}

export async function getFileInfo(fileKey: string): Promise<FigmaFile> {
  return figmaRequest<FigmaFile>(`/files/${fileKey}`);
}

// ============================================
// 노드 검색
// ============================================
function findNodesByName(
  node: FigmaNode,
  name: string,
  results: FigmaNode[] = []
): FigmaNode[] {
  if (node.name === name) {
    results.push(node);
  }
  if (node.children) {
    for (const child of node.children) {
      findNodesByName(child, name, results);
    }
  }
  return results;
}

function findNodesByType(
  node: FigmaNode,
  type: string,
  results: FigmaNode[] = []
): FigmaNode[] {
  if (node.type === type) {
    results.push(node);
  }
  if (node.children) {
    for (const child of node.children) {
      findNodesByType(child, type, results);
    }
  }
  return results;
}

// ============================================
// 이미지 내보내기 URL 가져오기
// ============================================
interface ImageExportResponse {
  images: Record<string, string>;
}

export async function exportNodeImages(
  fileKey: string,
  nodeIds: string[],
  options: {
    format?: 'jpg' | 'png' | 'svg' | 'pdf';
    scale?: number;
  } = {}
): Promise<Map<string, string>> {
  const format = options.format ?? 'jpg';
  const scale = options.scale ?? 2;

  const idsParam = nodeIds.join(',');
  const response = await figmaRequest<ImageExportResponse>(
    `/images/${fileKey}?ids=${idsParam}&format=${format}&scale=${scale}`
  );

  const result = new Map<string, string>();
  for (const [nodeId, url] of Object.entries(response.images)) {
    result.set(nodeId, url);
  }

  return result;
}

// ============================================
// 12-Grid 배너 조립
// ============================================
export interface BannerSlot {
  frameId: string;
  imageNodeId: string;
  mainCopyNodeId: string;
  subCopyNodeId: string;
}

export interface AssemblyResult {
  fileKey: string;
  slots: Array<{
    strategyId: string;
    nodeId: string;
    thumbnailUrl?: string;
  }>;
  editUrl: string;
}

/**
 * 12-Grid 배너 조립
 *
 * 템플릿 구조 (예상):
 * - Page: "Banners"
 *   - Frame: "Grid"
 *     - Frame: "Slot-1" ~ "Slot-12"
 *       - Rectangle: "Image" (ImageFill)
 *       - Text: "MainCopy"
 *       - Text: "SubCopy"
 */
export async function assembleBanners(
  fileKey: string,
  strategies: Strategy[],
  imageUrls: Map<string, string>
): Promise<AssemblyResult> {
  console.log('[Figma] 배너 조립 시작...');

  // Figma 파일 정보 조회
  const fileInfo = await getFileInfo(fileKey);
  console.log(`[Figma] 파일: ${fileInfo.name}`);

  // 슬롯 노드 찾기
  const document = fileInfo.document;
  const slots = findBannerSlots(document);

  if (slots.length < strategies.length) {
    console.warn(`[Figma] 슬롯 부족: ${slots.length}개 발견, ${strategies.length}개 필요`);
  }

  // 각 슬롯에 전략 매핑 (Figma Plugin API로 업데이트 필요)
  // REST API만으로는 직접 수정이 불가능하므로 매핑 정보만 반환
  const assemblySlots = strategies.slice(0, slots.length).map((strategy, index) => ({
    strategyId: strategy.id!,
    nodeId: slots[index].frameId,
    strategy: {
      mainCopy: strategy.mainCopy,
      subCopy: strategy.subCopy,
      imageUrl: imageUrls.get(strategy.id!) ?? '',
    },
  }));

  // 썸네일 생성 (기존 슬롯 이미지 내보내기)
  const nodeIds = slots.map((s) => s.frameId);
  let thumbnails = new Map<string, string>();

  try {
    thumbnails = await exportNodeImages(fileKey, nodeIds, {
      format: 'jpg',
      scale: 1,
    });
  } catch (error) {
    console.warn('[Figma] 썸네일 생성 실패:', error);
  }

  const result: AssemblyResult = {
    fileKey,
    slots: assemblySlots.map((slot) => ({
      strategyId: slot.strategyId,
      nodeId: slot.nodeId,
      thumbnailUrl: thumbnails.get(slot.nodeId),
    })),
    editUrl: `https://www.figma.com/file/${fileKey}`,
  };

  console.log(`[Figma] ${result.slots.length}개 슬롯 조립 완료`);
  return result;
}

// ============================================
// 배너 슬롯 찾기
// ============================================
function findBannerSlots(document: FigmaNode): BannerSlot[] {
  const slots: BannerSlot[] = [];

  // "Slot-N" 패턴의 프레임 찾기
  const allFrames = findNodesByType(document, 'FRAME');
  const slotFrames = allFrames.filter((f) => /^Slot-\d+$/.test(f.name));

  for (const frame of slotFrames) {
    const imageNode = frame.children?.find(
      (c) => c.name === 'Image' || c.type === 'RECTANGLE'
    );
    const mainCopyNode = frame.children?.find(
      (c) => c.name === 'MainCopy' || (c.type === 'TEXT' && c.name.includes('Main'))
    );
    const subCopyNode = frame.children?.find(
      (c) => c.name === 'SubCopy' || (c.type === 'TEXT' && c.name.includes('Sub'))
    );

    if (imageNode && mainCopyNode && subCopyNode) {
      slots.push({
        frameId: frame.id,
        imageNodeId: imageNode.id,
        mainCopyNodeId: mainCopyNode.id,
        subCopyNodeId: subCopyNode.id,
      });
    }
  }

  // 슬롯 번호순 정렬
  slots.sort((a, b) => {
    const numA = parseInt(a.frameId.match(/\d+/)?.[0] ?? '0');
    const numB = parseInt(b.frameId.match(/\d+/)?.[0] ?? '0');
    return numA - numB;
  });

  return slots;
}

// ============================================
// Figma Plugin 데이터 생성 (수동 업데이트용)
// ============================================
export interface PluginUpdatePayload {
  fileKey: string;
  updates: Array<{
    nodeId: string;
    type: 'IMAGE' | 'TEXT';
    value: string;
  }>;
}

export function generatePluginPayload(
  fileKey: string,
  strategies: Strategy[],
  imageUrls: Map<string, string>,
  slots: BannerSlot[]
): PluginUpdatePayload {
  const updates: PluginUpdatePayload['updates'] = [];

  strategies.forEach((strategy, index) => {
    if (index >= slots.length) return;
    const slot = slots[index];

    // 이미지 업데이트
    const imageUrl = imageUrls.get(strategy.id!);
    if (imageUrl) {
      updates.push({
        nodeId: slot.imageNodeId,
        type: 'IMAGE',
        value: imageUrl,
      });
    }

    // 메인 카피 업데이트
    updates.push({
      nodeId: slot.mainCopyNodeId,
      type: 'TEXT',
      value: strategy.mainCopy,
    });

    // 서브 카피 업데이트
    updates.push({
      nodeId: slot.subCopyNodeId,
      type: 'TEXT',
      value: strategy.subCopy,
    });
  });

  return { fileKey, updates };
}

// ============================================
// 고해상도 이미지 내보내기 (다운로드용)
// ============================================
export async function exportHighResImages(
  fileKey: string,
  strategies: Strategy[],
  slots: BannerSlot[]
): Promise<Map<string, string>> {
  console.log('[Figma] 고해상도 이미지 내보내기...');

  const nodeIds = slots.slice(0, strategies.length).map((s) => s.frameId);

  const images = await exportNodeImages(fileKey, nodeIds, {
    format: 'png',
    scale: 3, // 3x 해상도
  });

  // 전략 ID와 매핑
  const result = new Map<string, string>();
  strategies.forEach((strategy, index) => {
    if (index >= slots.length) return;
    const url = images.get(slots[index].frameId);
    if (url) {
      result.set(strategy.id!, url);
    }
  });

  console.log(`[Figma] ${result.size}개 이미지 내보내기 완료`);
  return result;
}

// ============================================
// Figma 편집 URL 생성
// ============================================
export function getFigmaEditUrl(fileKey: string, nodeId?: string): string {
  let url = `https://www.figma.com/file/${fileKey}`;
  if (nodeId) {
    url += `?node-id=${encodeURIComponent(nodeId)}`;
  }
  return url;
}

// ============================================
// 템플릿 복제 (Figma Plugin 필요)
// ============================================
export async function duplicateTemplate(
  fileKey: string,
  projectName: string
): Promise<{ newFileKey: string; editUrl: string }> {
  // Figma REST API는 파일 복제를 지원하지 않음
  // Figma Plugin 또는 수동 복제 필요

  console.log('[Figma] 템플릿 복제는 Figma 앱에서 수동으로 진행해주세요.');
  console.log(`[Figma] 템플릿: https://www.figma.com/file/${fileKey}`);

  // 임시: 원본 파일 반환
  return {
    newFileKey: fileKey,
    editUrl: `https://www.figma.com/file/${fileKey}`,
  };
}
