import { useState } from 'react';
import { X, Download, FileText, Image as ImageIcon, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: { label: string; url: string; type: 'pdf' | 'image' | 'word' }[];
  candidateName?: string;
}

export function DocumentViewerModal({ isOpen, onClose, documents, candidateName }: DocumentViewerModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (!isOpen || documents.length === 0) return null;

  const currentDoc = documents[activeIndex];
  const isPdf = currentDoc.type === 'pdf';
  const isWord = currentDoc.type === 'word';

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
  const handleResetZoom = () => setZoom(1);

  const handlePrev = () => {
    setActiveIndex(prev => (prev > 0 ? prev - 1 : documents.length - 1));
    setZoom(1);
  };
  const handleNext = () => {
    setActiveIndex(prev => (prev < documents.length - 1 ? prev + 1 : 0));
    setZoom(1);
  };

  const toggleFullscreen = () => setIsFullscreen(prev => !prev);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        onClick={onClose}
      >
        {/* Backdrop */}
        <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs" />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 10 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => e.stopPropagation()}
          className={`relative z-10 bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-200 ${
            isFullscreen ? 'fixed inset-0 m-0 w-screen h-screen rounded-none' : 'w-full max-w-5xl h-[85vh]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50/80 border-b border-slate-200 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-blue-600 shadow-2xs">
                {isPdf || isWord ? <FileText className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
              </div>
              <div className="flex flex-col">
                <h3 className="text-slate-900 font-semibold text-xs leading-tight">{currentDoc.label}</h3>
                <p className="text-slate-500 text-[11px] font-medium mt-0.5">
                  {candidateName && `${candidateName} · `}
                  {isPdf ? 'PDF File' : isWord ? 'Word Document (.docx / .doc)' : 'Image File'}
                  {documents.length > 1 && ` · ${activeIndex + 1} of ${documents.length}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Zoom Controls */}
              {!isPdf && !isWord && (
                <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-0.5 mr-1 shadow-2xs">
                  <button onClick={handleZoomOut} className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer focus:outline-none">
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={handleResetZoom} className="px-2 h-7 flex items-center justify-center text-slate-700 hover:text-slate-900 text-[11px] font-semibold rounded-lg hover:bg-slate-50 transition-colors min-w-[42px] cursor-pointer focus:outline-none">
                    {Math.round(zoom * 100)}%
                  </button>
                  <button onClick={handleZoomIn} className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer focus:outline-none">
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Fullscreen Toggle */}
              <button onClick={toggleFullscreen} className="w-9 h-9 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer border border-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <Maximize2 className="w-4 h-4" />
              </button>

              {/* Download */}
              <a
                href={currentDoc.url}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="h-9 px-3.5 flex items-center gap-1.5 bg-[#1d4076] hover:bg-[#255093] text-white rounded-xl text-xs font-semibold transition-colors shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Download className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Download</span>
              </a>

              {/* Close */}
              <button onClick={onClose} className="w-9 h-9 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Document Content */}
          <div className="flex-1 relative overflow-hidden bg-slate-100/50">
            {/* Navigation Arrows */}
            {documents.length > 1 && (
              <>
                <button
                  onClick={handlePrev}
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white border border-slate-200 shadow-sm rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNext}
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white border border-slate-200 shadow-sm rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Content Viewers by Type */}
            {isPdf ? (
              <iframe
                src={`${currentDoc.url}#toolbar=1&navpanes=0`}
                className="w-full h-full border-0 bg-white"
                title={currentDoc.label}
              />
            ) : isWord ? (
              <div className="w-full h-full flex flex-col bg-slate-50">
                <div className="bg-blue-50/90 border-b border-blue-100 px-4 py-2 flex items-center justify-between text-xs text-blue-900">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span className="font-semibold">Microsoft Word Document (.docx / .doc)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <a
                      href={`https://docs.google.com/viewer?url=${encodeURIComponent(currentDoc.url)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 hover:text-blue-900 font-semibold underline"
                    >
                      Open in Google Docs
                    </a>
                    <span>·</span>
                    <a
                      href={currentDoc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="text-blue-700 hover:text-blue-900 font-semibold underline"
                    >
                      Download Original
                    </a>
                  </div>
                </div>
                <iframe
                  src={`https://docs.google.com/viewer?url=${encodeURIComponent(currentDoc.url)}&embedded=true`}
                  className="flex-1 w-full border-0 bg-white"
                  title={currentDoc.label}
                />
              </div>
            ) : (
              /* Image Viewer */
              <div className="w-full h-full flex items-center justify-center overflow-auto p-4 md:p-8">
                <img
                  src={currentDoc.url}
                  alt={currentDoc.label}
                  className="max-w-full max-h-full object-contain rounded-xl shadow-xs transition-transform duration-200 select-none bg-white border border-slate-200"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                  draggable={false}
                />
              </div>
            )}
          </div>

          {/* Document Tabs */}
          {documents.length > 1 && (
            <div className="flex justify-center items-center gap-2 p-3 bg-white border-t border-slate-200 shrink-0">
              {documents.map((doc, idx) => (
                <button
                  key={idx}
                  onClick={() => { setActiveIndex(idx); setZoom(1); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    idx === activeIndex
                      ? 'bg-blue-600 text-white font-semibold shadow-2xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
                  }`}
                >
                  {doc.type === 'pdf' ? <FileText className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                  {doc.label}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
