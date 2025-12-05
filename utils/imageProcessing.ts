
import { FilterSettings, HistogramData } from '../types';

/**
 * Main Image Processing Pipeline
 * We manipulate pixel data directly on a Canvas ImageData object.
 * This demonstrates "low-level" understanding required for the course.
 */

// Helper: Clamp value between 0 and 255
const clamp = (val: number) => Math.max(0, Math.min(255, val));

// 1. Histogram Calculation
export const calculateHistogram = (data: Uint8ClampedArray): HistogramData => {
  const hist = {
    r: new Array(256).fill(0),
    g: new Array(256).fill(0),
    b: new Array(256).fill(0),
    l: new Array(256).fill(0),
  };

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    // Simple luminance
    const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

    hist.r[r]++;
    hist.g[g]++;
    hist.b[b]++;
    hist.l[l]++;
  }

  return hist;
};

// 2. Histogram Equalization (Grayscale)
const applyHistogramEqualization = (data: Uint8ClampedArray, width: number, height: number) => {
  const hist = new Array(256).fill(0);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    hist[l]++;
    data[i] = l; data[i+1] = l; data[i+2] = l;
  }

  const cdf = new Array(256).fill(0);
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    sum += hist[i];
    cdf[i] = sum;
  }

  const totalPixels = width * height;
  const map = new Array(256).fill(0);
  for (let i = 0; i < 256; i++) {
    map[i] = Math.round((cdf[i] / totalPixels) * 255);
  }

  for (let i = 0; i < data.length; i += 4) {
    const val = data[i];
    const newVal = map[val];
    data[i] = newVal; data[i + 1] = newVal; data[i + 2] = newVal;
  }
};

// 3. Gaussian Blur (Convolution)
const getGaussianKernel = (radius: number) => {
  const sigma = radius / 2;
  const size = radius * 2 + 1;
  const kernel = new Array(size * size);
  let sum = 0;
  
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const exp = -(x * x + y * y) / (2 * sigma * sigma);
      const weight = Math.exp(exp) / (2 * Math.PI * sigma * sigma);
      kernel[(y + radius) * size + (x + radius)] = weight;
      sum += weight;
    }
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= sum;
  return { kernel, size };
};

const applyConvolution = (data: Uint8ClampedArray, width: number, height: number, radius: number) => {
  if (radius === 0) return;
  const { kernel, size } = getGaussianKernel(radius);
  const half = Math.floor(size / 2);
  const copy = new Uint8ClampedArray(data);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0;
      for (let ky = 0; ky < size; ky++) {
        for (let kx = 0; kx < size; kx++) {
          const py = Math.min(height - 1, Math.max(0, y + ky - half));
          const px = Math.min(width - 1, Math.max(0, x + kx - half));
          const offset = (py * width + px) * 4;
          const weight = kernel[ky * size + kx];
          r += copy[offset] * weight;
          g += copy[offset + 1] * weight;
          b += copy[offset + 2] * weight;
        }
      }
      const offset = (y * width + x) * 4;
      data[offset] = r; data[offset + 1] = g; data[offset + 2] = b;
    }
  }
};

// 4. Sobel Operator
const applySobel = (data: Uint8ClampedArray, width: number, height: number) => {
  const copy = new Uint8ClampedArray(data);
  for(let i=0; i<copy.length; i+=4) {
      const avg = (copy[i] + copy[i+1] + copy[i+2]) / 3;
      copy[i] = avg; copy[i+1] = avg; copy[i+2] = avg;
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let gx = 0, gy = 0;
      // Row Above
      let p1 = (copy[((y-1)*width + (x-1))*4]);
      let p2 = (copy[((y-1)*width + x)*4]);
      let p3 = (copy[((y-1)*width + (x+1))*4]);
      // Current Row
      let p4 = (copy[(y*width + (x-1))*4]);
      let p6 = (copy[(y*width + (x+1))*4]);
      // Row Below
      let p7 = (copy[((y+1)*width + (x-1))*4]);
      let p8 = (copy[((y+1)*width + x)*4]);
      let p9 = (copy[((y+1)*width + (x+1))*4]);

      gx = (-1*p1) + (1*p3) + (-2*p4) + (2*p6) + (-1*p7) + (1*p9);
      gy = (-1*p1) + (-2*p2) + (-1*p3) + (1*p7) + (2*p8) + (1*p9);

      const val = clamp(Math.sqrt(gx * gx + gy * gy));
      const offset = (y * width + x) * 4;
      data[offset] = val; data[offset + 1] = val; data[offset + 2] = val;
    }
  }
};

// 5. Kuwahara Filter
const applyKuwahara = (data: Uint8ClampedArray, width: number, height: number, radius: number) => {
  const copy = new Uint8ClampedArray(data);
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      
      const meansR = [0,0,0,0], meansG = [0,0,0,0], meansB = [0,0,0,0];
      const vars = [0,0,0,0];
      const counts = [0,0,0,0];
      
      const ranges = [
        { xStart: -radius, xEnd: 0, yStart: -radius, yEnd: 0 },
        { xStart: 0, xEnd: radius, yStart: -radius, yEnd: 0 },
        { xStart: -radius, xEnd: 0, yStart: 0, yEnd: radius },
        { xStart: 0, xEnd: radius, yStart: 0, yEnd: radius }
      ];

      for (let k = 0; k < 4; k++) {
        let sumR = 0, sumG = 0, sumB = 0, count = 0;
        const range = ranges[k];
        
        for (let dy = range.yStart; dy <= range.yEnd; dy++) {
          for (let dx = range.xStart; dx <= range.xEnd; dx++) {
            const ny = Math.min(height - 1, Math.max(0, y + dy));
            const nx = Math.min(width - 1, Math.max(0, x + dx));
            const off = (ny * width + nx) * 4;
            
            sumR += copy[off];
            sumG += copy[off+1];
            sumB += copy[off+2];
            count++;
          }
        }
        meansR[k] = sumR / count;
        meansG[k] = sumG / count;
        meansB[k] = sumB / count;
        counts[k] = count;
      }

      for (let k = 0; k < 4; k++) {
        let sumSqDiff = 0;
        const range = ranges[k];
        const mr = meansR[k], mg = meansG[k], mb = meansB[k];

        for (let dy = range.yStart; dy <= range.yEnd; dy++) {
          for (let dx = range.xStart; dx <= range.xEnd; dx++) {
            const ny = Math.min(height - 1, Math.max(0, y + dy));
            const nx = Math.min(width - 1, Math.max(0, x + dx));
            const off = (ny * width + nx) * 4;
            const dr = copy[off] - mr;
            const dg = copy[off+1] - mg;
            const db = copy[off+2] - mb;
            sumSqDiff += (dr*dr + dg*dg + db*db);
          }
        }
        vars[k] = sumSqDiff / counts[k];
      }

      let minVar = vars[0];
      let minIdx = 0;
      for(let k=1; k<4; k++) {
        if (vars[k] < minVar) {
          minVar = vars[k];
          minIdx = k;
        }
      }

      const off = (y * width + x) * 4;
      data[off] = meansR[minIdx];
      data[off+1] = meansG[minIdx];
      data[off+2] = meansB[minIdx];
    }
  }
};

// 6. K-Means Clustering
const applyKMeans = (data: Uint8ClampedArray, width: number, height: number, k: number) => {
  const centroids = [];
  for (let i = 0; i < k; i++) {
    const idx = Math.floor(Math.random() * (data.length / 4)) * 4;
    centroids.push({
      r: data[idx],
      g: data[idx+1],
      b: data[idx+2]
    });
  }

  const MAX_ITER = 3; 
  const stride = 4; 

  for (let iter = 0; iter < MAX_ITER; iter++) {
    const sums = new Array(k).fill(0).map(() => ({ r: 0, g: 0, b: 0, count: 0 }));

    for (let i = 0; i < data.length; i += 4 * stride) {
       const r = data[i], g = data[i+1], b = data[i+2];
       let minDist = Number.MAX_VALUE;
       let clusterIdx = 0;

       for (let c = 0; c < k; c++) {
         const cent = centroids[c];
         const dist = (r - cent.r)**2 + (g - cent.g)**2 + (b - cent.b)**2;
         if (dist < minDist) {
           minDist = dist;
           clusterIdx = c;
         }
       }
       sums[clusterIdx].r += r;
       sums[clusterIdx].g += g;
       sums[clusterIdx].b += b;
       sums[clusterIdx].count++;
    }

    for (let c = 0; c < k; c++) {
      if (sums[c].count > 0) {
        centroids[c].r = sums[c].r / sums[c].count;
        centroids[c].g = sums[c].g / sums[c].count;
        centroids[c].b = sums[c].b / sums[c].count;
      }
    }
  }

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i+1], b = data[i+2];
    let minDist = Number.MAX_VALUE;
    let clusterIdx = 0;

    for (let c = 0; c < k; c++) {
      const cent = centroids[c];
      const dist = (r - cent.r)**2 + (g - cent.g)**2 + (b - cent.b)**2;
      if (dist < minDist) {
        minDist = dist;
        clusterIdx = c;
      }
    }

    data[i] = centroids[clusterIdx].r;
    data[i+1] = centroids[clusterIdx].g;
    data[i+2] = centroids[clusterIdx].b;
  }
};

// 7. Floyd-Steinberg Dithering (Error Diffusion)
const applyFloydSteinberg = (data: Uint8ClampedArray, width: number, height: number) => {
  // We need a float buffer to hold errors, standard Uint8ClampedArray won't handle negative errors
  const luma = new Float32Array(width * height);
  
  // Convert to grayscale first for the dither map
  for (let i = 0; i < width * height; i++) {
    const r = data[i*4];
    const g = data[i*4+1];
    const b = data[i*4+2];
    luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const oldPixel = luma[idx];
      const newPixel = oldPixel < 128 ? 0 : 255; // 1-bit quantization
      luma[idx] = newPixel;
      const quantError = oldPixel - newPixel;

      // Propagate error to neighbors
      if (x + 1 < width) 
        luma[y * width + (x + 1)] += quantError * (7 / 16);
      if (x - 1 >= 0 && y + 1 < height) 
        luma[(y + 1) * width + (x - 1)] += quantError * (3 / 16);
      if (y + 1 < height) 
        luma[(y + 1) * width + x] += quantError * (5 / 16);
      if (x + 1 < width && y + 1 < height) 
        luma[(y + 1) * width + (x + 1)] += quantError * (1 / 16);
    }
  }

  // Write back to main buffer
  for (let i = 0; i < width * height; i++) {
    const val = luma[i];
    data[i*4] = val;
    data[i*4+1] = val;
    data[i*4+2] = val;
  }
};

// 8. Chromatic Aberration (Glitch)
const applyGlitch = (data: Uint8ClampedArray, width: number, height: number, offset: number) => {
  const copy = new Uint8ClampedArray(data);
  for (let i = 0; i < width * height; i++) {
     // Current pixel index
     const idx = i * 4;
     
     // Red channel shift (left)
     let rIdx = i - offset;
     if (rIdx < 0) rIdx = i;
     
     // Blue channel shift (right)
     let bIdx = i + offset;
     if (bIdx >= width * height) bIdx = i;

     data[idx] = copy[rIdx * 4]; // Shifted Red
     // Green stays
     data[idx + 2] = copy[bIdx * 4 + 2]; // Shifted Blue
  }
};

// 9. Scanlines
const applyScanlines = (data: Uint8ClampedArray, width: number, height: number) => {
  for (let y = 0; y < height; y++) {
    // Darken every other line
    if (y % 2 === 0) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        data[i] = data[i] * 0.7;
        data[i+1] = data[i+1] * 0.7;
        data[i+2] = data[i+2] * 0.7;
      }
    }
  }
};

/**
 * Main Processor Function
 */
export const processImage = (
  originalImageData: ImageData,
  settings: FilterSettings
): ImageData => {
  const width = originalImageData.width;
  const height = originalImageData.height;
  const newImageData = new ImageData(
    new Uint8ClampedArray(originalImageData.data),
    width,
    height
  );
  const data = newImageData.data;

  // 1. Histogram Equalization
  if (settings.equalize) {
    applyHistogramEqualization(data, width, height);
  }

  // 2. Point Processing (Brightness/Contrast)
  const factor = (259 * (settings.contrast + 255)) / (255 * (259 - settings.contrast));

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (settings.grayscale && !settings.equalize && !settings.sobel && !settings.dithering) {
      const avg = 0.299 * r + 0.587 * g + 0.114 * b;
      r = avg; g = avg; b = avg;
    }

    if (settings.contrast !== 0) {
      r = factor * (r - 128) + 128;
      g = factor * (g - 128) + 128;
      b = factor * (b - 128) + 128;
    }

    if (settings.brightness !== 0) {
      r += settings.brightness; g += settings.brightness; b += settings.brightness;
    }

    if (settings.threshold !== null && !settings.dithering) {
      const avg = (r + g + b) / 3;
      const bin = avg > settings.threshold ? 255 : 0;
      r = bin; g = bin; b = bin;
    }

    data[i] = clamp(r); data[i + 1] = clamp(g); data[i + 2] = clamp(b);
  }

  // 3. Artistic / Convolution
  if (settings.kuwahara) {
    applyKuwahara(data, width, height, settings.kuwaharaRadius);
  } else if (settings.blur > 0) {
    applyConvolution(data, width, height, settings.blur);
  }

  // 4. ML Segmentation
  if (settings.kmeans) {
    applyKMeans(data, width, height, settings.kCentroids);
  }

  // 5. Retro/Cyberpunk Effects (New in v4.0)
  if (settings.glitch > 0) {
    applyGlitch(data, width, height, settings.glitch);
  }

  if (settings.scanlines) {
    applyScanlines(data, width, height);
  }

  // Dithering must happen near the end as it converts to 1-bit usually
  if (settings.dithering) {
    applyFloydSteinberg(data, width, height);
  }

  // 6. Edge Detection
  if (settings.sobel) {
    applySobel(data, width, height);
  }

  return newImageData;
};
