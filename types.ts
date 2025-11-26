
export interface ProcessedImage {
  id: string;
  originalFile: File;
  previewUrl: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  convertedBlob?: Blob;
  convertedUrl?: string;
  convertedSize?: number;
  originalSize: number;
  savings?: number;
  aiName?: string; 
  error?: string;
}

export interface ConversionStats {
  totalFiles: number;
  totalOriginalSize: number;
  totalConvertedSize: number;
  totalSaved: number;
}

export interface AppSettings {
  auto_download: boolean;
  quality: number;
  prefix: string;
  smart_naming: boolean;
}
