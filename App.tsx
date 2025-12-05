
import React, { useState, useEffect, useRef } from 'react';
import { Upload, Sliders, RefreshCw, Download, Activity, Brain, Grid, Palette, Eye, EyeOff, Sun, Contrast as ContrastIcon, Droplet, Hash, Type, Zap, Monitor } from 'lucide-react';
import { HistogramViewer } from './components/HistogramViewer';
import { processImage, calculateHistogram } from './utils/imageProcessing';
import { FilterSettings, HistogramData } from './types';

const INITIAL_SETTINGS: FilterSettings = {
  grayscale: false,
  brightness: 0,
  contrast: 0,
  threshold: null,
  blur: 0,
  sobel: false,
  equalize: false,
  kuwahara: false,
  kuwaharaRadius: 3,
  kmeans: false,
  kCentroids: 4,
  dithering: false,
  glitch: 0,
  scanlines: false,
};

const App: React.FC = () => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [settings, setSettings] = useState<FilterSettings>(INITIAL_SETTINGS);
  const [processing, setProcessing] = useState(false);
  const [histData, setHistData] = useState<HistogramData | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const originalImageDataRef = useRef<ImageData | null>(null);

  // Initial Load
  useEffect(() => {
    const img = new Image();
    img.src = "https://picsum.photos/800/600";
    img.crossOrigin = "Anonymous";
    img.onload = () => handleImageLoad(img);
  }, []);

  // Handlers
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => handleImageLoad(img);
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageLoad = (img: HTMLImageElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Resize for performance
    const MAX_WIDTH = 800;
    let width = img.width;
    let height = img.height;
    
    if (width > MAX_WIDTH) {
        const scale = MAX_WIDTH / width;
        width = MAX_WIDTH;
        height = height * scale;
    }

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      originalImageDataRef.current = imageData;
      setImageSrc(img.src);
      
      const hist = calculateHistogram(imageData.data);
      setHistData(hist);
      setSettings(INITIAL_SETTINGS);
    }
  };

  // Processing Effect
  useEffect(() => {
    if (!originalImageDataRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    setProcessing(true);
    
    // Defer processing to next tick to allow UI to update state (show spinner)
    const timer = setTimeout(() => {
      if (!originalImageDataRef.current) return;
      const processedData = processImage(originalImageDataRef.current, settings);
      ctx.putImageData(processedData, 0, 0);
      const newHist = calculateHistogram(processedData.data);
      setHistData(newHist);
      setProcessing(false);
    }, 10);

    return () => clearTimeout(timer);
  }, [settings]);

  // Comparison
  const startCompare = () => {
    if (!originalImageDataRef.current || !canvasRef.current) return;
    setIsComparing(true);
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) ctx.putImageData(originalImageDataRef.current, 0, 0);
  };

  const stopCompare = () => {
    if (!originalImageDataRef.current || !canvasRef.current) return;
    setIsComparing(false);
    const ctx = canvasRef.current.getContext('2d');
    const processedData = processImage(originalImageDataRef.current, settings);
    if (ctx) ctx.putImageData(processedData, 0, 0);
  };
  
  const downloadImage = () => {
    const link = document.createElement('a');
    link.download = 'dip-artlab-result.png';
    link.href = canvasRef.current?.toDataURL() || '';
    link.click();
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col md:flex-row font-sans overflow-hidden">
      
      {/* Sidebar Controls */}
      <aside className="w-full md:w-80 bg-gray-900 border-r border-gray-800 flex flex-col h-screen z-20 shadow-2xl">
        <div className="p-6 border-b border-gray-800 bg-gray-900">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent tracking-tight">
            DIP ArtLab 4.0
          </h1>
          <p className="text-xs text-gray-500 mt-1 font-mono">Advanced Image Analysis</p>
        </div>

        <div className="p-4 space-y-6 flex-1 overflow-y-auto custom-scrollbar">
          
          {/* Upload */}
          <div className="group relative">
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleImageUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <button className="w-full py-2.5 px-4 bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center gap-2 transition-all border border-gray-700 group-hover:border-cyan-500/50 text-sm font-medium">
              <Upload size={16} className="text-cyan-400" />
              <span>Upload Image</span>
            </button>
          </div>

          {/* Advanced Algorithms */}
          <div className="space-y-4">
             <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
               <Brain size={12} className="text-purple-400" />
               Advanced Suite
             </div>
            
            {/* K-Means */}
            <div className={`p-3 rounded-lg border transition-all ${settings.kmeans ? 'bg-purple-900/20 border-purple-500/50' : 'bg-gray-800/50 border-gray-700'}`}>
               <div className="flex items-center justify-between mb-3">
                 <span className="text-sm font-semibold text-purple-200">ML Segmentation</span>
                 <button 
                  onClick={() => setSettings(s => ({ ...s, kmeans: !s.kmeans }))}
                  className={`w-9 h-5 rounded-full transition-colors relative ${settings.kmeans ? 'bg-purple-500' : 'bg-gray-600'}`}
                 >
                   <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${settings.kmeans ? 'left-5' : 'left-1'}`} />
                 </button>
               </div>
               {settings.kmeans && (
                 <div className="space-y-2">
                   <div className="flex justify-between text-xs text-gray-400">
                     <span>Clusters (K)</span>
                     <span>{settings.kCentroids}</span>
                   </div>
                   <input
                    type="range" min="2" max="16" step="1"
                    value={settings.kCentroids}
                    onChange={(e) => setSettings(s => ({ ...s, kCentroids: Number(e.target.value) }))}
                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                 </div>
               )}
            </div>

            {/* Kuwahara */}
            <div className={`p-3 rounded-lg border transition-all ${settings.kuwahara ? 'bg-pink-900/20 border-pink-500/50' : 'bg-gray-800/50 border-gray-700'}`}>
               <div className="flex items-center justify-between mb-3">
                 <span className="text-sm font-semibold text-pink-200">Oil Painting</span>
                 <button 
                  onClick={() => setSettings(s => ({ ...s, kuwahara: !s.kuwahara }))}
                  className={`w-9 h-5 rounded-full transition-colors relative ${settings.kuwahara ? 'bg-pink-500' : 'bg-gray-600'}`}
                 >
                   <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${settings.kuwahara ? 'left-5' : 'left-1'}`} />
                 </button>
               </div>
               {settings.kuwahara && (
                 <div className="space-y-2">
                   <div className="flex justify-between text-xs text-gray-400">
                     <span>Filter Radius</span>
                     <span>{settings.kuwaharaRadius}px</span>
                   </div>
                   <input
                    type="range" min="2" max="10" step="1"
                    value={settings.kuwaharaRadius}
                    onChange={(e) => setSettings(s => ({ ...s, kuwaharaRadius: Number(e.target.value) }))}
                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-pink-500"
                  />
                 </div>
               )}
            </div>
          </div>

          {/* Retro / Cyberpunk Tools */}
          <div className="space-y-4">
             <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
               <Zap size={12} className="text-yellow-400" />
               Retro / Glitch
             </div>

             <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700">
                {/* Dithering */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Grid size={14} className="text-gray-400"/>
                    <span className="text-sm text-gray-300">Floyd-Steinberg Dither</span>
                  </div>
                  <button 
                    onClick={() => setSettings(s => ({ ...s, dithering: !s.dithering }))}
                    className={`w-9 h-5 rounded-full transition-colors relative ${settings.dithering ? 'bg-yellow-500' : 'bg-gray-600'}`}
                  >
                   <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${settings.dithering ? 'left-5' : 'left-1'}`} />
                  </button>
                </div>

                {/* Scanlines */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Monitor size={14} className="text-gray-400"/>
                    <span className="text-sm text-gray-300">CRT Scanlines</span>
                  </div>
                   <button 
                    onClick={() => setSettings(s => ({ ...s, scanlines: !s.scanlines }))}
                    className={`w-9 h-5 rounded-full transition-colors relative ${settings.scanlines ? 'bg-green-500' : 'bg-gray-600'}`}
                  >
                   <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${settings.scanlines ? 'left-5' : 'left-1'}`} />
                  </button>
                </div>

                {/* Glitch Slider */}
                <div>
                   <div className="flex justify-between text-xs mb-1 text-gray-400">
                     <span className="flex items-center gap-1">RGB Shift</span>
                     <span>{settings.glitch}px</span>
                   </div>
                   <input
                    type="range" min="0" max="20"
                    value={settings.glitch}
                    onChange={(e) => setSettings(s => ({ ...s, glitch: Number(e.target.value) }))}
                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-red-500"
                  />
                </div>
             </div>
          </div>

          {/* Standard Tools */}
          <div className="space-y-4">
             <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
               <Sliders size={12} className="text-cyan-400" />
               Basic Adjustments
             </div>

             <div className="grid grid-cols-3 gap-2">
                <button 
                  onClick={() => setSettings(s => ({ ...INITIAL_SETTINGS, equalize: !s.equalize }))}
                  className={`p-2 rounded border text-xs font-medium transition-all flex flex-col items-center gap-1 ${settings.equalize ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400' : 'bg-gray-800 border-gray-700 hover:bg-gray-700'}`}
                >
                  <Activity size={16} />
                  <span>Equalize</span>
                </button>
                <button 
                  onClick={() => setSettings(s => ({ ...INITIAL_SETTINGS, sobel: !s.sobel }))}
                  className={`p-2 rounded border text-xs font-medium transition-all flex flex-col items-center gap-1 ${settings.sobel ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-gray-800 border-gray-700 hover:bg-gray-700'}`}
                >
                  <Grid size={16} />
                  <span>Sobel</span>
                </button>
                <button 
                  onClick={() => setSettings(s => ({ ...s, grayscale: !s.grayscale }))}
                  className={`p-2 rounded border text-xs font-medium transition-all flex flex-col items-center gap-1 ${settings.grayscale ? 'bg-gray-500/20 border-gray-400 text-gray-300' : 'bg-gray-800 border-gray-700 hover:bg-gray-700'}`}
                >
                  <Type size={16} />
                  <span>B&W</span>
                </button>
             </div>

             {/* Sliders */}
             <div className="space-y-4 bg-gray-800/30 p-3 rounded-lg border border-gray-700/50">
                {/* Brightness */}
                <div>
                   <div className="flex justify-between text-xs mb-1 text-gray-400">
                     <span className="flex items-center gap-1"><Sun size={10}/> Brightness</span>
                     <span>{settings.brightness}</span>
                   </div>
                   <input
                    type="range" min="-100" max="100"
                    value={settings.brightness}
                    onChange={(e) => setSettings(s => ({ ...s, brightness: Number(e.target.value) }))}
                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                </div>
                {/* Contrast */}
                <div>
                   <div className="flex justify-between text-xs mb-1 text-gray-400">
                     <span className="flex items-center gap-1"><ContrastIcon size={10}/> Contrast</span>
                     <span>{settings.contrast}</span>
                   </div>
                   <input
                    type="range" min="-100" max="100"
                    value={settings.contrast}
                    onChange={(e) => setSettings(s => ({ ...s, contrast: Number(e.target.value) }))}
                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                </div>
                {/* Blur */}
                <div>
                   <div className="flex justify-between text-xs mb-1 text-gray-400">
                     <span className="flex items-center gap-1"><Droplet size={10}/> Blur</span>
                     <span>{settings.blur}px</span>
                   </div>
                   <input
                    type="range" min="0" max="10"
                    value={settings.blur}
                    onChange={(e) => setSettings(s => ({ ...s, blur: Number(e.target.value) }))}
                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                </div>
             </div>

             {/* Threshold */}
             <div className="bg-gray-800/30 p-3 rounded-lg border border-gray-700/50">
                <div className="flex items-center justify-between mb-2">
                   <div className="flex items-center gap-2 text-xs text-gray-300">
                     <Hash size={12}/>
                     <span>Binary Threshold</span>
                   </div>
                   <input 
                     type="checkbox"
                     checked={settings.threshold !== null}
                     onChange={(e) => setSettings(s => ({ ...s, threshold: e.target.checked ? 128 : null }))}
                     className="rounded bg-gray-700 border-gray-600 text-cyan-500 focus:ring-offset-gray-900"
                   />
                </div>
                {settings.threshold !== null && (
                   <input
                    type="range" min="0" max="255"
                    value={settings.threshold}
                    onChange={(e) => setSettings(s => ({ ...s, threshold: Number(e.target.value) }))}
                    className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                )}
             </div>

             <button 
                onClick={() => setSettings(INITIAL_SETTINGS)}
                className="w-full py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-400 rounded-lg text-xs flex items-center justify-center gap-2 transition-colors"
             >
               <RefreshCw size={12} />
               Reset All
             </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative flex flex-col h-screen overflow-hidden">
        {/* Toolbar */}
        <header className="h-14 border-b border-gray-800 bg-gray-900/80 backdrop-blur flex items-center justify-between px-6 z-10">
           <div className="flex items-center gap-4">
              <span className="text-sm text-gray-400">Resolution: <span className="text-gray-200">{canvasRef.current ? `${canvasRef.current.width}x${canvasRef.current.height}` : 'Loading...'}</span></span>
              {processing && <span className="flex items-center gap-2 text-xs text-cyan-400"><RefreshCw size={10} className="animate-spin"/> Processing...</span>}
           </div>
           
           <div className="flex gap-3">
             <button 
                onMouseDown={startCompare}
                onMouseUp={stopCompare}
                onMouseLeave={stopCompare}
                className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded text-sm text-gray-300 border border-gray-700 flex items-center gap-2 active:scale-95 transition-transform select-none"
             >
               {isComparing ? <EyeOff size={14} className="text-red-400" /> : <Eye size={14} />}
               {isComparing ? 'Original' : 'Compare'}
             </button>
             <button 
                onClick={downloadImage}
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 rounded text-sm text-white flex items-center gap-2 shadow-lg shadow-cyan-900/20 active:scale-95 transition-transform"
             >
               <Download size={14} />
               Export
             </button>
           </div>
        </header>

        {/* Canvas Area */}
        <div className="flex-1 flex items-center justify-center p-8 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-gray-950 relative overflow-hidden">
           {/* Grid Background */}
           <div className="absolute inset-0 opacity-10" 
                style={{ backgroundImage: 'linear-gradient(#333 1px, transparent 1px), linear-gradient(90deg, #333 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
           </div>
           
           <div className="relative shadow-2xl shadow-black/50 border border-gray-800 rounded-lg overflow-hidden transition-all duration-300">
             <canvas 
               ref={canvasRef}
               className="block max-w-full max-h-[80vh] object-contain"
             />
             {processing && (
               <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px] flex items-center justify-center">
                  <div className="w-full h-1 bg-gray-800 absolute top-0 overflow-hidden">
                     <div className="h-full bg-cyan-500 animate-pulse"></div>
                  </div>
               </div>
             )}
           </div>

           {/* Floating Histogram */}
           <div className="absolute bottom-6 right-6 w-80 z-10 opacity-90 hover:opacity-100 transition-opacity">
              <HistogramViewer data={histData} channel="rgb" />
           </div>
        </div>
      </main>
    </div>
  );
};

export default App;
