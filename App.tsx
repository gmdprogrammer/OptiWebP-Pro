import React, { useState, useCallback } from 'react';
import { Zap, Image as ImageIcon, Trash2, Download, Loader2, Layers, Settings, Wand2, FolderOpen } from 'lucide-react';
import DropZone from './components/DropZone';
import ConversionItem from './components/ConversionItem';
import BulkOptimizer from './components/BulkOptimizer';
import SettingsPanel from './components/SettingsPanel';
import { ProcessedImage, ConversionStats } from './types';
import { convertToWebP } from './services/imageProcessing';
import { generateSmartFilename } from './services/geminiService';
import JSZip from 'jszip';

const MAX_FILE_SIZE_MB = 50; // Increased for Desktop

type Tab = 'manual' | 'folder' | 'settings';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('manual');
  const [images, setImages] = useState<ProcessedImage[]>([]);
  const [isZipping, setIsZipping] = useState(false);
  
  // Stats for manual converter
  const stats: ConversionStats = images.reduce(
    (acc, img) => {
      if (img.status === 'completed') {
        acc.totalFiles += 1;
        acc.totalOriginalSize += img.originalSize;
        acc.totalConvertedSize += (img.convertedSize || 0);
        acc.totalSaved += img.originalSize - (img.convertedSize || 0);
      }
      return acc;
    },
    { totalFiles: 0, totalOriginalSize: 0, totalConvertedSize: 0, totalSaved: 0 }
  );

  const handleFilesDropped = useCallback(async (files: File[]) => {
    const newImages: ProcessedImage[] = files.map(file => ({
      id: Math.random().toString(36).substring(7),
      originalFile: file,
      previewUrl: URL.createObjectURL(file),
      status: 'pending',
      progress: 0,
      originalSize: file.size
    }));

    const validImages = newImages.filter(img => {
      const isTooLarge = img.originalSize > MAX_FILE_SIZE_MB * 1024 * 1024;
      if (isTooLarge) {
        console.warn(`File ${img.originalFile.name} is too large (Max ${MAX_FILE_SIZE_MB}MB)`);
      }
      return !isTooLarge;
    });

    setImages(prev => [...validImages, ...prev]);

    // Process queue
    for (const image of validImages) {
      setImages(prev => prev.map(p => p.id === image.id ? { ...p, status: 'processing' } : p));
      
      try {
        const webpBlob = await convertToWebP(image.originalFile);
        const convertedUrl = URL.createObjectURL(webpBlob);
        const savings = ((image.originalSize - webpBlob.size) / image.originalSize) * 100;

        // Non-blocking AI naming
        generateSmartFilename(webpBlob).then(aiName => {
          if (aiName) {
            setImages(prev => prev.map(p => 
              p.id === image.id ? { ...p, aiName } : p
            ));
          }
        });

        setImages(prev => prev.map(p => 
          p.id === image.id ? {
            ...p,
            status: 'completed',
            convertedBlob: webpBlob,
            convertedUrl,
            convertedSize: webpBlob.size,
            savings,
            progress: 100
          } : p
        ));

      } catch (error) {
        console.error("Conversion error", error);
        setImages(prev => prev.map(p => 
          p.id === image.id ? { ...p, status: 'error', error: 'Conversion failed' } : p
        ));
      }
    }
  }, []);

  const handleDownloadAll = async () => {
    const completedImages = images.filter(img => img.status === 'completed');
    if (completedImages.length === 0) return;

    setIsZipping(true);
    try {
      const zip = new JSZip();
      const nameCounts: Record<string, number> = {};

      completedImages.forEach(img => {
        if (img.convertedBlob) {
          let baseName = img.aiName || img.originalFile.name.replace(/\.[^/.]+$/, "");
          // Ensure unique names in zip
          if (nameCounts[baseName]) {
            nameCounts[baseName] += 1;
            baseName = `${baseName}-${nameCounts[baseName]}`;
          } else {
            nameCounts[baseName] = 1;
          }
          zip.file(`${baseName}.webp`, img.convertedBlob);
        }
      });

      const content = await zip.generateAsync({ type: "blob" });
      const zipName = `optiwebp-batch-${new Date().toISOString().slice(0, 10)}.zip`;
      
      // Trigger download
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = zipName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

    } catch (error) {
      console.error("Error zipping files:", error);
      alert("Failed to create zip archive.");
    } finally {
      setIsZipping(false);
    }
  };

  const clearAll = () => {
    images.forEach(img => {
      URL.revokeObjectURL(img.previewUrl);
      if (img.convertedUrl) URL.revokeObjectURL(img.convertedUrl);
    });
    setImages([]);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 font-sans selection:bg-primary-500/30">
      
      {/* Header */}
      <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50 pt-4">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-primary-500 to-primary-700 p-2 rounded-xl shadow-lg shadow-primary-900/20">
              <Zap className="text-white" size={20} fill="currentColor" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                OptiWebP <span className="text-primary-400 font-normal">Pro</span>
              </h1>
            </div>
          </div>
          
          {/* Desktop Navigation */}
          <nav className="flex gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700/50 shadow-inner">
             <button 
                onClick={() => setActiveTab('manual')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === 'manual' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'}`}
             >
                <Wand2 size={16} /> Convert
             </button>
             <button 
                onClick={() => setActiveTab('folder')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === 'folder' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'}`}
             >
                <FolderOpen size={16} /> Batch Folder
             </button>
             <button 
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === 'settings' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'}`}
             >
                <Settings size={16} /> Settings
             </button>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 pb-20">
        
        {/* TAB 1: MANUAL CONVERTER */}
        {activeTab === 'manual' && (
          <div className="space-y-8 animate-in fade-in duration-300">
             <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">Image Converter</h2>
                <p className="text-slate-400">Drag & drop images to convert to high-quality WebP.</p>
             </div>

            <div className="bg-slate-800/30 p-2 rounded-3xl border border-slate-700 shadow-xl backdrop-blur-sm">
              <DropZone onFilesDropped={handleFilesDropped} />
            </div>

            {images.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2 border-b border-slate-800 pb-4">
                  <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
                    <Layers size={20} className="text-primary-500" />
                    Processing Queue 
                    <span className="text-xs font-normal text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full">{images.length}</span>
                  </h3>
                  <div className="flex gap-3">
                    {stats.totalFiles > 0 && (
                        <button
                            onClick={handleDownloadAll}
                            disabled={isZipping}
                            className="flex items-center gap-2 text-sm font-medium bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-lg transition-all shadow-lg shadow-primary-900/20 disabled:opacity-50 disabled:cursor-not-allowed hover:translate-y-[-1px]"
                        >
                            {isZipping ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                            {isZipping ? 'Zipping...' : 'Download All'}
                        </button>
                    )}
                    <button 
                        onClick={clearAll}
                        className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors px-3 py-2 hover:bg-red-950/30 rounded-lg"
                    >
                        <Trash2 size={16} />
                        Clear List
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {images.map(img => (
                    <ConversionItem key={img.id} item={img} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: BATCH FOLDER */}
        {activeTab === 'folder' && <BulkOptimizer />}

        {/* TAB 3: SETTINGS */}
        {activeTab === 'settings' && <SettingsPanel />}

      </main>
    </div>
  );
};

export default App;