import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, RotateCcw, Coffee, Brain, Timer, Settings, 
  Volume2, VolumeX, Image as ImageIcon, Sparkles, Upload, X, Loader2 
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

type TimerMode = 'work' | 'shortBreak' | 'longBreak';

interface TimerSettings {
  work: number;
  shortBreak: number;
  longBreak: number;
}

const DEFAULT_SETTINGS: TimerSettings = {
  work: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

export default function App() {
  const [mode, setMode] = useState<TimerMode>('work');
  const [timeLeft, setTimeLeft] = useState(DEFAULT_SETTINGS.work);
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [showVisualSettings, setShowVisualSettings] = useState(false);
  const [settings, setSettings] = useState<TimerSettings>(DEFAULT_SETTINGS);

  // Visual Styles State
  const [visualSettings, setVisualSettings] = useState({
    scanlineOpacity: 0.1,
    glitchIntensity: 1,
    gridOpacity: 0.05,
    bgBlur: 12,
  });

  // Image Editing State
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const switchMode = useCallback((newMode: TimerMode) => {
    setMode(newMode);
    setTimeLeft(settings[newMode]);
    setIsActive(false);
  }, [settings]);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      if (timerRef.current) clearInterval(timerRef.current);
      
      if (mode === 'work') {
        switchMode('shortBreak');
      } else {
        switchMode('work');
      }
      
      if (!isMuted) {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.play().catch(() => {});
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, timeLeft, mode, switchMode, isMuted]);

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(settings[mode]);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = 1 - timeLeft / settings[mode];

  // Image Editing Logic
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSourceImage(reader.result as string);
        setEditedImage(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async () => {
    if (!sourceImage || !editPrompt) return;

    setIsProcessing(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const base64Data = sourceImage.split(',')[1];
      const mimeType = sourceImage.split(';')[0].split(':')[1];

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType,
              },
            },
            {
              text: editPrompt,
            },
          ],
        },
      });

      let foundImage = false;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setEditedImage(`data:image/png;base64,${part.inlineData.data}`);
          foundImage = true;
          break;
        }
      }

      if (!foundImage) {
        setError("Model did not return an edited image. Try a different prompt.");
      }
    } catch (err) {
      console.error(err);
      setError("Neural processing failed. Please check your connection or try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative cyber-grid overflow-hidden">
      {/* Background Scanline Effect */}
      <div 
        className="absolute inset-0 pointer-events-none z-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"
        style={{ opacity: visualSettings.scanlineOpacity }}
      ></div>

      {/* Dynamic Background Image */}
      {editedImage && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.2 }}
          className="absolute inset-0 z-0"
        >
          <img 
            src={editedImage} 
            alt="Background" 
            className="w-full h-full object-cover scale-110"
            style={{ filter: `blur(${visualSettings.bgBlur}px)` }}
            referrerPolicy="no-referrer"
          />
        </motion.div>
      )}

      {/* Grid Overlay */}
      <div 
        className="absolute inset-0 pointer-events-none cyber-grid"
        style={{ opacity: visualSettings.gridOpacity }}
      ></div>

      {/* Header */}
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute top-8 flex items-center gap-4 z-20"
      >
        <div className="px-4 py-1 border border-cyber-cyan/30 bg-cyber-cyan/5 backdrop-blur-sm rounded-sm">
          <span className="text-[10px] font-mono tracking-widest text-cyber-cyan uppercase">System Status: Operational</span>
        </div>
        <button 
          onClick={() => setIsMuted(!isMuted)}
          className="p-2 border border-white/10 hover:border-cyber-cyan/50 transition-colors rounded-sm bg-black/20 backdrop-blur-sm"
        >
          {isMuted ? <VolumeX size={16} className="text-red-500" /> : <Volume2 size={16} className="text-cyber-cyan" />}
        </button>
        <button 
          onClick={() => setShowImageEditor(true)}
          className="p-2 border border-white/10 hover:border-cyber-pink/50 transition-colors rounded-sm bg-black/20 backdrop-blur-sm group"
          title="Neural Image Processor"
        >
          <ImageIcon size={16} className="text-cyber-pink group-hover:scale-110 transition-transform" />
        </button>
      </motion.div>

      {/* Main Timer Container */}
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative z-10 w-full max-w-md p-8"
      >
        {/* Mode Selector */}
        <div className="flex justify-between mb-12 gap-2">
          {(['work', 'shortBreak', 'longBreak'] as TimerMode[]).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className={`flex-1 py-2 px-4 font-display text-[10px] uppercase tracking-tighter transition-all relative overflow-hidden group ${
                mode === m 
                  ? 'text-cyber-bg bg-cyber-cyan border-cyber-cyan' 
                  : 'text-cyber-cyan border border-cyber-cyan/30 hover:bg-cyber-cyan/10'
              }`}
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {m === 'work' && <Brain size={12} />}
                {m === 'shortBreak' && <Coffee size={12} />}
                {m === 'longBreak' && <Timer size={12} />}
                {m.replace(/([A-Z])/g, ' $1')}
              </span>
              {mode === m && (
                <motion.div 
                  layoutId="active-mode"
                  className="absolute inset-0 bg-cyber-cyan"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                />
              )}
            </button>
          ))}
        </div>

        {/* Timer Display */}
        <div className="relative aspect-square flex flex-col items-center justify-center border-2 border-white/5 rounded-full p-4 bg-black/10 backdrop-blur-sm">
          {/* Progress Ring */}
          <svg className="absolute inset-0 w-full h-full -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="48%"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-white/5"
            />
            <motion.circle
              cx="50%"
              cy="50%"
              r="48%"
              fill="none"
              stroke={mode === 'work' ? '#00ffff' : '#ff00ff'}
              strokeWidth="4"
              strokeDasharray="100 100"
              animate={{ strokeDashoffset: 100 - progress * 100 }}
              transition={{ duration: 1, ease: "linear" }}
              className="drop-shadow-[0_0_8px_rgba(0,255,255,0.5)]"
            />
          </svg>

          <div className="text-center z-10">
            <motion.h1 
              key={timeLeft}
              initial={{ scale: 1.1, opacity: 0.8 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-8xl font-display font-black tracking-tighter glitch-text mb-2"
            >
              {formatTime(timeLeft)}
            </motion.h1>
            <p className="text-xs font-mono text-cyber-cyan/60 uppercase tracking-[0.3em]">
              {mode === 'work' ? 'Focus Protocol' : 'Recovery Phase'}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-12 flex items-center justify-center gap-6">
          <div className="flex gap-2">
            <button 
              onClick={resetTimer}
              className="p-4 border border-white/10 hover:border-cyber-pink/50 text-white/40 hover:text-cyber-pink transition-all rounded-full bg-black/20 backdrop-blur-sm"
              title="Reset Protocol"
            >
              <RotateCcw size={20} />
            </button>
            <button 
              onClick={() => setShowVisualSettings(true)}
              className="p-4 border border-white/10 hover:border-cyber-cyan/50 text-white/40 hover:text-cyber-cyan transition-all rounded-full bg-black/20 backdrop-blur-sm"
              title="Visual Calibration"
            >
              <Sparkles size={20} />
            </button>
          </div>

          <button 
            onClick={toggleTimer}
            className={`w-20 h-20 flex items-center justify-center rounded-full transition-all ${
              isActive 
                ? 'bg-cyber-pink text-cyber-bg shadow-[0_0_30px_rgba(255,0,255,0.4)]' 
                : 'bg-cyber-cyan text-cyber-bg shadow-[0_0_30px_rgba(0,255,255,0.4)]'
            }`}
          >
            {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
          </button>

          <button 
            onClick={() => setShowSettings(true)}
            className="p-4 border border-white/10 hover:border-cyber-cyan/50 text-white/40 hover:text-cyber-cyan transition-all rounded-full bg-black/20 backdrop-blur-sm"
            title="System Config"
          >
            <Settings size={24} />
          </button>
        </div>
      </motion.div>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-bg/90 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-black border border-cyber-cyan/30 p-8 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-16 h-16 bg-cyber-cyan/10 rotate-45 translate-x-8 -translate-y-8 border-b border-cyber-cyan/30"></div>
              
              <h2 className="text-xl font-display text-cyber-cyan uppercase mb-8 flex items-center gap-2">
                <Settings size={20} /> Configuration
              </h2>

              <div className="space-y-6">
                {(Object.keys(settings) as Array<keyof TimerSettings>).map((key) => (
                  <div key={key} className="space-y-2">
                    <label className="text-[10px] font-mono uppercase text-white/40 tracking-widest">
                      {key.replace(/([A-Z])/g, ' $1')} (Minutes)
                    </label>
                    <input 
                      type="number" 
                      value={settings[key] / 60}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 1;
                        setSettings(prev => ({ ...prev, [key]: val * 60 }));
                      }}
                      className="w-full bg-white/5 border border-white/10 p-3 font-mono text-cyber-cyan focus:border-cyber-cyan outline-none transition-colors"
                    />
                  </div>
                ))}
              </div>

              <button 
                onClick={() => {
                  setShowSettings(false);
                  setTimeLeft(settings[mode]);
                }}
                className="w-full mt-8 py-4 bg-cyber-cyan text-cyber-bg font-display uppercase tracking-widest hover:bg-white transition-colors"
              >
                Apply Changes
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image Editor Modal */}
      <AnimatePresence>
        {showImageEditor && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-bg/95 backdrop-blur-xl"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="w-full max-w-2xl bg-black border border-cyber-pink/30 p-8 relative overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              <button 
                onClick={() => setShowImageEditor(false)}
                className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>

              <h2 className="text-2xl font-display text-cyber-pink uppercase mb-8 flex items-center gap-3">
                <Sparkles size={24} /> Neural Image Processor
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Upload Section */}
                <div className="space-y-4">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`aspect-square border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all ${
                      sourceImage ? 'border-cyber-cyan/30' : 'border-white/10 hover:border-cyber-cyan/50'
                    }`}
                  >
                    {sourceImage ? (
                      <img src={sourceImage} alt="Source" className="w-full h-full object-cover opacity-80" />
                    ) : (
                      <>
                        <Upload size={32} className="text-white/20 mb-2" />
                        <p className="text-[10px] font-mono uppercase text-white/40">Upload Source Data</p>
                      </>
                    )}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImageUpload} 
                      className="hidden" 
                      accept="image/*"
                    />
                  </div>
                  {sourceImage && (
                    <button 
                      onClick={() => setSourceImage(null)}
                      className="text-[10px] font-mono uppercase text-red-500/60 hover:text-red-500 transition-colors"
                    >
                      Clear Source
                    </button>
                  )}
                </div>

                {/* Processing Section */}
                <div className="flex flex-col gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase text-white/40 tracking-widest">Processing Commands</label>
                    <textarea 
                      value={editPrompt}
                      onChange={(e) => setEditPrompt(e.target.value)}
                      placeholder="e.g. 'Add a retro cyberpunk filter', 'Make it look like a night city'..."
                      className="w-full h-32 bg-white/5 border border-white/10 p-4 font-mono text-cyber-cyan focus:border-cyber-pink outline-none transition-colors resize-none text-sm"
                    />
                  </div>

                  <button 
                    onClick={processImage}
                    disabled={!sourceImage || !editPrompt || isProcessing}
                    className={`w-full py-4 font-display uppercase tracking-widest flex items-center justify-center gap-3 transition-all ${
                      isProcessing 
                        ? 'bg-white/10 text-white/40 cursor-not-allowed' 
                        : 'bg-cyber-pink text-cyber-bg hover:bg-white'
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={20} className="animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Sparkles size={20} />
                        Execute Uplink
                      </>
                    )}
                  </button>

                  {error && (
                    <div className="p-3 border border-red-500/30 bg-red-500/5 text-red-500 text-[10px] font-mono uppercase">
                      Error: {error}
                    </div>
                  )}
                </div>
              </div>

              {/* Result Preview */}
              {editedImage && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 pt-8 border-t border-white/10"
                >
                  <p className="text-[10px] font-mono uppercase text-cyber-cyan tracking-widest mb-4">Output Preview</p>
                  <div className="relative aspect-video w-full overflow-hidden border border-cyber-cyan/30">
                    <img src={editedImage} alt="Result" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 pointer-events-none border-2 border-cyber-cyan/20 animate-pulse"></div>
                  </div>
                  <button 
                    onClick={() => setShowImageEditor(false)}
                    className="mt-4 text-[10px] font-mono uppercase text-cyber-cyan hover:underline"
                  >
                    Use as Background
                  </button>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Visual Settings Modal */}
      <AnimatePresence>
        {showVisualSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-bg/90 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-black border border-cyber-cyan/30 p-8 relative overflow-hidden"
            >
              <button 
                onClick={() => setShowVisualSettings(false)}
                className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>

              <h2 className="text-xl font-display text-cyber-cyan uppercase mb-8 flex items-center gap-2">
                <Sparkles size={20} /> Visual Calibration
              </h2>

              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-mono uppercase text-white/40">
                    <span>Scanline Intensity</span>
                    <span className="text-cyber-cyan">{Math.round(visualSettings.scanlineOpacity * 100)}%</span>
                  </div>
                  <input 
                    type="range" min="0" max="0.5" step="0.01"
                    value={visualSettings.scanlineOpacity}
                    onChange={(e) => setVisualSettings(prev => ({ ...prev, scanlineOpacity: parseFloat(e.target.value) }))}
                    className="w-full accent-cyber-cyan"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-mono uppercase text-white/40">
                    <span>Grid Visibility</span>
                    <span className="text-cyber-cyan">{Math.round(visualSettings.gridOpacity * 100)}%</span>
                  </div>
                  <input 
                    type="range" min="0" max="0.2" step="0.01"
                    value={visualSettings.gridOpacity}
                    onChange={(e) => setVisualSettings(prev => ({ ...prev, gridOpacity: parseFloat(e.target.value) }))}
                    className="w-full accent-cyber-cyan"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-mono uppercase text-white/40">
                    <span>Background Blur</span>
                    <span className="text-cyber-cyan">{visualSettings.bgBlur}px</span>
                  </div>
                  <input 
                    type="range" min="0" max="40" step="1"
                    value={visualSettings.bgBlur}
                    onChange={(e) => setVisualSettings(prev => ({ ...prev, bgBlur: parseInt(e.target.value) }))}
                    className="w-full accent-cyber-cyan"
                  />
                </div>
              </div>

              <button 
                onClick={() => setShowVisualSettings(false)}
                className="w-full mt-8 py-4 bg-cyber-cyan text-cyber-bg font-display uppercase tracking-widest hover:bg-white transition-colors"
              >
                Confirm Sync
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <div className="absolute bottom-8 text-[10px] font-mono text-white/20 tracking-[0.5em] uppercase z-10">
        Neural Focus Interface v2.0.4
      </div>
    </div>
  );
}
