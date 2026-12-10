export interface SitemapBuildResult {
  xml: string
  urlCount: number
  courseCount: number
  fromFallback: boolean
  generatedAt: string
}

export interface SitemapWriteResult extends SitemapBuildResult {
  wrotePublic: boolean
  wroteDist: boolean
}

export declare function buildSitemapXml(options?: {
  baseUrl?: string
  supabaseUrl?: string
  supabaseKey?: string
}): Promise<SitemapBuildResult>

export declare function writeLocalSitemapFiles(options?: {
  rootDir?: string
  baseUrl?: string
  supabaseUrl?: string
  supabaseKey?: string
}): Promise<SitemapWriteResult>
