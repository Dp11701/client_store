import type { BodyMeasurements } from './measurements';

export type SizeConfidence = 'high' | 'medium' | 'low';

export interface SizeRecommendation {
  productId: string;
  productTitle: string;
  sizeChartId: string;
  sizeChartName: string;
  measurements: BodyMeasurements;
  recommendedSize: string;
  alternateSize?: string;
  confidence: SizeConfidence;
  scoreGap: number;
  recommendedInStock: boolean;
  advice: string;
  aiEnabled: boolean;
  disclaimer: string;
  userPhotoUrl?: string;
  photoUploaded?: boolean;
  generatedImageUrl?: string;
  /** true khi Gemini trả ảnh dựng mới; false = đang xem ảnh upload gốc */
  tryOnImageGenerated?: boolean;
}

export type StylistJobStatus =
  | 'queued'
  | 'processing_size'
  | 'consulting_ai'
  | 'generating_image'
  | 'completed'
  | 'failed';

export interface StylistJob {
  id: string;
  status: StylistJobStatus;
  progress: number;
  message: string;
  result: SizeRecommendation | null;
  error: string | null;
}

export interface StylistStatus {
  phase: number;
  aiEnabled: boolean;
  features: {
    sizeRecommendation: boolean;
    geminiAdvice: boolean;
    virtualTryOn: boolean;
    photoUpload?: boolean;
    asyncJobs?: boolean;
  };
}
