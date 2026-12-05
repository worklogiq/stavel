export interface ScreenshotRecord {
  key?: string;
  audience?: string;
  variant?: string;
  path?: string;
  sha256?: string;
  dimensions?: { width: number; height: number };
}

export interface ImageManifest {
  schemaVersion?: number;
  guide?: string;
  variants?: (string | { key: string })[];
  screenshots?: ScreenshotRecord[];
  brokenLinks?: unknown[];
}
