
export interface FilterSettings {
  grayscale: boolean;
  brightness: number; // -100 to 100
  contrast: number;   // -100 to 100
  threshold: number | null; // 0-255 or null if off
  blur: number; // 0-10 kernel radius
  sobel: boolean;
  equalize: boolean;
  
  // Advanced Algorithms (v3.0)
  kuwahara: boolean;       // Oil Painting Effect
  kuwaharaRadius: number;  // 2-10
  kmeans: boolean;         // ML Segmentation
  kCentroids: number;      // 2-16 colors

  // Cyberpunk/Retro Suite (v4.0)
  dithering: boolean;      // Floyd-Steinberg Error Diffusion
  glitch: number;          // Chromatic Aberration Offset (0-20)
  scanlines: boolean;      // CRT Effect
}

export interface HistogramData {
  r: number[];
  g: number[];
  b: number[];
  l: number[]; // Luminance/Gray
}

export type HistogramPoint = {
  value: number;
  count: number;
};
