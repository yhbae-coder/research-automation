/**
 * OnAir - Supabase 클라이언트 및 데이터베이스 작업
 *
 * 테이블 구조:
 * - projects: 프로젝트 메타데이터
 * - assets: 업로드된 이미지 및 분석 결과
 * - strategies: 12-Grid 전략 세트
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type {
  Project,
  Asset,
  Strategy,
  ProjectStatus,
  VisualConstraints
} from '../types/index.js';

// ============================================
// Database Types (Supabase Generated)
// ============================================
export interface Database {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string;
          user_input_target: string;
          product_name: string;
          product_features: string;
          status: ProjectStatus;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['projects']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['projects']['Insert']>;
      };
      assets: {
        Row: {
          id: string;
          project_id: string;
          asset_type: 'PRODUCT_IMAGE' | 'REFERENCE_URL';
          analysis_json: VisualConstraints | null;
          storage_url: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['assets']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['assets']['Insert']>;
      };
      strategies: {
        Row: {
          id: string;
          project_id: string;
          awareness_level: number;
          psych_trigger: string;
          main_copy: string;
          sub_copy: string;
          visual_prompt: string;
          why_it_works: string;
          generated_image_url: string | null;
          figma_node_id: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['strategies']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['strategies']['Insert']>;
      };
    };
  };
}

// ============================================
// Supabase Client Singleton
// ============================================
let supabase: SupabaseClient<Database> | null = null;

export function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables');
    }

    supabase = createClient<Database>(supabaseUrl, supabaseKey);
  }
  return supabase;
}

// ============================================
// Project Operations
// ============================================
export async function createProject(input: {
  target: string;
  productName: string;
  productFeatures: string;
}): Promise<Project> {
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('projects')
    .insert({
      user_input_target: input.target,
      product_name: input.productName,
      product_features: input.productFeatures,
      status: 'ANALYZING',
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create project: ${error.message}`);

  return {
    id: data.id,
    userInputTarget: data.user_input_target,
    productName: data.product_name,
    productFeatures: data.product_features,
    status: data.status,
    createdAt: data.created_at,
  };
}

export async function updateProjectStatus(
  projectId: string,
  status: ProjectStatus
): Promise<void> {
  const client = getSupabaseClient();

  const { error } = await client
    .from('projects')
    .update({ status })
    .eq('id', projectId);

  if (error) throw new Error(`Failed to update project status: ${error.message}`);
}

export async function getProject(projectId: string): Promise<Project | null> {
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('projects')
    .select()
    .eq('id', projectId)
    .single();

  if (error) return null;

  return {
    id: data.id,
    userInputTarget: data.user_input_target,
    productName: data.product_name,
    productFeatures: data.product_features,
    status: data.status,
    createdAt: data.created_at,
  };
}

// ============================================
// Asset Operations
// ============================================
export async function createAsset(input: {
  projectId: string;
  assetType: 'PRODUCT_IMAGE' | 'REFERENCE_URL';
  storageUrl: string;
  analysisJson?: VisualConstraints;
}): Promise<Asset> {
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('assets')
    .insert({
      project_id: input.projectId,
      asset_type: input.assetType,
      storage_url: input.storageUrl,
      analysis_json: input.analysisJson ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create asset: ${error.message}`);

  return {
    id: data.id,
    projectId: data.project_id,
    assetType: data.asset_type,
    storageUrl: data.storage_url,
    analysisJson: data.analysis_json ?? undefined,
  };
}

export async function updateAssetAnalysis(
  assetId: string,
  analysisJson: VisualConstraints
): Promise<void> {
  const client = getSupabaseClient();

  const { error } = await client
    .from('assets')
    .update({ analysis_json: analysisJson })
    .eq('id', assetId);

  if (error) throw new Error(`Failed to update asset analysis: ${error.message}`);
}

export async function getProjectAssets(projectId: string): Promise<Asset[]> {
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('assets')
    .select()
    .eq('project_id', projectId);

  if (error) throw new Error(`Failed to get assets: ${error.message}`);

  return data.map(row => ({
    id: row.id,
    projectId: row.project_id,
    assetType: row.asset_type,
    storageUrl: row.storage_url,
    analysisJson: row.analysis_json ?? undefined,
  }));
}

// ============================================
// Strategy Operations
// ============================================
export async function createStrategy(input: Strategy): Promise<Strategy> {
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('strategies')
    .insert({
      project_id: input.projectId,
      awareness_level: input.awarenessLevel,
      psych_trigger: input.psychTrigger,
      main_copy: input.mainCopy,
      sub_copy: input.subCopy,
      visual_prompt: input.visualPrompt,
      why_it_works: input.whyItWorks,
      generated_image_url: input.generatedImageUrl ?? null,
      figma_node_id: input.figmaNodeId ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create strategy: ${error.message}`);

  return {
    id: data.id,
    projectId: data.project_id,
    awarenessLevel: data.awareness_level as Strategy['awarenessLevel'],
    psychTrigger: data.psych_trigger as Strategy['psychTrigger'],
    mainCopy: data.main_copy,
    subCopy: data.sub_copy,
    visualPrompt: data.visual_prompt,
    whyItWorks: data.why_it_works,
    generatedImageUrl: data.generated_image_url ?? undefined,
    figmaNodeId: data.figma_node_id ?? undefined,
  };
}

export async function createStrategies(strategies: Strategy[]): Promise<Strategy[]> {
  const client = getSupabaseClient();

  const insertData = strategies.map(s => ({
    project_id: s.projectId,
    awareness_level: s.awarenessLevel,
    psych_trigger: s.psychTrigger,
    main_copy: s.mainCopy,
    sub_copy: s.subCopy,
    visual_prompt: s.visualPrompt,
    why_it_works: s.whyItWorks,
    generated_image_url: s.generatedImageUrl ?? null,
    figma_node_id: s.figmaNodeId ?? null,
  }));

  const { data, error } = await client
    .from('strategies')
    .insert(insertData)
    .select();

  if (error) throw new Error(`Failed to create strategies: ${error.message}`);

  return data.map(row => ({
    id: row.id,
    projectId: row.project_id,
    awarenessLevel: row.awareness_level as Strategy['awarenessLevel'],
    psychTrigger: row.psych_trigger as Strategy['psychTrigger'],
    mainCopy: row.main_copy,
    subCopy: row.sub_copy,
    visualPrompt: row.visual_prompt,
    whyItWorks: row.why_it_works,
    generatedImageUrl: row.generated_image_url ?? undefined,
    figmaNodeId: row.figma_node_id ?? undefined,
  }));
}

export async function updateStrategyImage(
  strategyId: string,
  imageUrl: string
): Promise<void> {
  const client = getSupabaseClient();

  const { error } = await client
    .from('strategies')
    .update({ generated_image_url: imageUrl })
    .eq('id', strategyId);

  if (error) throw new Error(`Failed to update strategy image: ${error.message}`);
}

export async function updateStrategyFigmaNode(
  strategyId: string,
  figmaNodeId: string
): Promise<void> {
  const client = getSupabaseClient();

  const { error } = await client
    .from('strategies')
    .update({ figma_node_id: figmaNodeId })
    .eq('id', strategyId);

  if (error) throw new Error(`Failed to update strategy Figma node: ${error.message}`);
}

export async function getProjectStrategies(projectId: string): Promise<Strategy[]> {
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('strategies')
    .select()
    .eq('project_id', projectId)
    .order('awareness_level', { ascending: true });

  if (error) throw new Error(`Failed to get strategies: ${error.message}`);

  return data.map(row => ({
    id: row.id,
    projectId: row.project_id,
    awarenessLevel: row.awareness_level as Strategy['awarenessLevel'],
    psychTrigger: row.psych_trigger as Strategy['psychTrigger'],
    mainCopy: row.main_copy,
    subCopy: row.sub_copy,
    visualPrompt: row.visual_prompt,
    whyItWorks: row.why_it_works,
    generatedImageUrl: row.generated_image_url ?? undefined,
    figmaNodeId: row.figma_node_id ?? undefined,
  }));
}

// ============================================
// SQL Migration Script (Reference)
// ============================================
export const MIGRATION_SQL = `
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_input_target TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_features TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ANALYZING'
    CHECK (status IN ('ANALYZING', 'GENERATING', 'COMPLETED', 'FAILED')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Assets table
CREATE TABLE IF NOT EXISTS assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('PRODUCT_IMAGE', 'REFERENCE_URL')),
  analysis_json JSONB,
  storage_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Strategies table (12-Grid units)
CREATE TABLE IF NOT EXISTS strategies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  awareness_level INTEGER NOT NULL CHECK (awareness_level BETWEEN 1 AND 5),
  psych_trigger TEXT NOT NULL,
  main_copy TEXT NOT NULL,
  sub_copy TEXT NOT NULL,
  visual_prompt TEXT NOT NULL,
  why_it_works TEXT NOT NULL,
  generated_image_url TEXT,
  figma_node_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_assets_project_id ON assets(project_id);
CREATE INDEX IF NOT EXISTS idx_strategies_project_id ON strategies(project_id);
CREATE INDEX IF NOT EXISTS idx_strategies_awareness ON strategies(awareness_level);

-- Row Level Security (RLS)
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE strategies ENABLE ROW LEVEL SECURITY;

-- Policies (adjust based on your auth setup)
CREATE POLICY "Allow all operations on projects" ON projects FOR ALL USING (true);
CREATE POLICY "Allow all operations on assets" ON assets FOR ALL USING (true);
CREATE POLICY "Allow all operations on strategies" ON strategies FOR ALL USING (true);
`;
