import React, { useState, useEffect, useRef } from 'react';
import { PhotoIcon, ArrowDownTrayIcon, TrashIcon, SparklesIcon, ClipboardIcon } from './Icons';
import { analyzeImage } from '../services/geminiService';

export const Base64Converter: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiDescription, setAiDescription] = useState<string | null>(null);

  // Auto-convert when input changes
  useEffect(() => {
    const timer = setTimeout(() => {
      convertTextToImage(inputText);
    }, 500); // Debounce
    return () => clearTimeout(timer);
  }, [inputText]);

  const convertTextToImage = (text: string) => {
    setError(null);
    setAiDescription(null);
    
    if (!text.trim()) {
      setImageSrc(null);
      return;
    }

    let candidate = "";

    // Strategy 1: Explicit Data URI Header
    // 优先匹配标准的 data:image/...;base64, 开头的字符串
    const headerRegex = /data:image\/([a-zA-Z]+);base64,/;
    const headerMatch = text.match(headerRegex);
    
    if (headerMatch && headerMatch.index !== undefined) {
      const header = headerMatch[0];
      const startIndex = headerMatch.index + header.length;
      let body = "";
      
      // 从 header 结束处开始提取，直到遇到非 Base64 字符
      for (let i = startIndex; i < text.length; i++) {
        const char = text[i];
        if (/\s/.test(char)) continue;
        // 允许标准字符 + URL 安全字符
        if (/[A-Za-z0-9+/=\-_]/.test(char)) {
           body += char;
        } else {
           break;
        }
      }
      candidate = header + body;
    }

    // Strategy 2: JSON Key-Value Pair (e.g. "data": "...")
    // 专门针对用户需求的 "data": "..." 格式，以及常见的 JSON 字段名
    if (!candidate) {
        // 匹配 "key": "value" 模式，key 可以是 data, image, img, src, source, base64, content
        const jsonKeyRegex = /"(?:data|image|img|src|source|base64|content)"\s*:\s*"([^"]+)"/i;
        const keyMatch = text.match(jsonKeyRegex);
        if (keyMatch) {
            candidate = keyMatch[1];
        }
    }

    // Strategy 3: Longest continuous Base64 string
    // 启发式搜索：寻找最长的连续 Base64 字符序列（适用于 raw dump, html 属性等）
    if (!candidate) {
        // 寻找长度至少为 20 的 Base64 序列
        const matches = text.match(/[A-Za-z0-9+/=\-_]{20,}/g);
        if (matches && matches.length > 0) {
            // 选择最长的一段，通常是图片数据
            candidate = matches.reduce((a, b) => a.length > b.length ? a : b);
        }
    }
    
    // Strategy 4: Raw input fallback
    // 如果上面都没找到，尝试直接清洗整个输入
    if (!candidate) {
        candidate = text;
    }

    // Processing the candidate
    if (candidate) {
        // 1. Remove whitespace
        let clean = candidate.replace(/\s/g, '');
        
        // 2. Normalize URL-safe characters (- to +, _ to /)
        if (clean.indexOf('-') > -1 || clean.indexOf('_') > -1) {
            clean = clean.replace(/-/g, '+').replace(/_/g, '/');
        }

        // 3. Add Header if missing
        if (!clean.startsWith('data:image')) {
            // 默认假设为 png，如果实际是 jpg 浏览器通常也能通过数据头识别渲染
            clean = `data:image/png;base64,${clean}`;
        }
        
        setImageSrc(clean);
    }
  };

  const handleClear = () => {
    setInputText('');
    setImageSrc(null);
    setError(null);
    setAiDescription(null);
  };

  const handleDownload = () => {
    if (!imageSrc) return;
    const link = document.createElement('a');
    link.href = imageSrc;
    link.download = `converted-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setInputText(text);
    } catch (err) {
      console.error('Failed to read clipboard contents: ', err);
      alert("无法读取剪贴板，请手动粘贴。");
    }
  };

  const handleAnalyze = async () => {
    if (!imageSrc) return;
    
    setIsAnalyzing(true);
    setAiDescription(null);
    
    try {
      // Extract clean base64 and mime type
      const match = imageSrc.match(/^data:(image\/[a-zA-Z]+);base64,(.+)$/);
      let base64Data = "";
      let mimeType = "image/png";

      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      } else {
         base64Data = imageSrc.split(',')[1];
      }

      const description = await analyzeImage(base64Data, mimeType);
      setAiDescription(description);
    } catch (e: any) {
      setAiDescription(`错误: ${e.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Input Section */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-zinc-300 font-medium flex items-center gap-2">
            <ClipboardIcon className="w-5 h-5 text-indigo-400" />
            输入内容
          </label>
          <div className="flex gap-2">
             <button 
              onClick={handlePaste}
              className="text-xs px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-md transition-colors"
            >
              粘贴
            </button>
            <button 
              onClick={handleClear}
              className="text-xs px-3 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-md transition-colors"
            >
              清空
            </button>
          </div>
        </div>
        
        <div className="relative group">
          <textarea
            className="w-full h-[500px] bg-zinc-900/50 backdrop-blur-sm border border-zinc-700 rounded-xl p-4 text-zinc-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none custom-scrollbar shadow-inner"
            placeholder="支持粘贴：&#10;1. 纯 Base64 字符串&#10;2. JSON 字段 (如 &quot;data&quot;:&quot;...&quot;)&#10;3. HTML 标签 (如 src=&quot;...&quot;)&#10;4. CSS 代码"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            spellCheck={false}
          />
          <div className="absolute bottom-4 right-4 text-xs text-zinc-500 bg-zinc-900/80 px-2 py-1 rounded">
            {inputText.length > 0 ? `${inputText.length} 字符` : '等待输入...'}
          </div>
        </div>

        {error && (
           <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 text-yellow-200 text-sm rounded-lg animate-pulse">
             ⚠️ {error}
           </div>
        )}
      </div>

      {/* Output Section */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-zinc-300 font-medium flex items-center gap-2">
            <PhotoIcon className="w-5 h-5 text-indigo-400" />
            图片预览
          </label>
          {imageSrc && !error && (
            <div className="flex gap-2">
               {/* Bonus Gemini Feature */}
               {process.env.API_KEY && (
                 <button 
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-md shadow-lg shadow-indigo-500/20 transition-all"
                 >
                   <SparklesIcon className="w-3.5 h-3.5" />
                   {isAnalyzing ? '分析中...' : 'AI 分析内容'}
                 </button>
               )}
              <button 
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md shadow-lg shadow-emerald-500/20 transition-all"
              >
                <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                下载图片
              </button>
            </div>
          )}
        </div>

        <div className="h-[500px] bg-zinc-900/50 backdrop-blur-sm border border-zinc-700 border-dashed rounded-xl flex flex-col items-center justify-center relative overflow-hidden group">
          {imageSrc ? (
            <>
              <div className="absolute inset-0 pattern-dots pointer-events-none opacity-20"></div>
              <img 
                src={imageSrc} 
                alt="Converted" 
                className="max-w-full max-h-full object-contain p-4 z-10 shadow-2xl transition-transform duration-300"
                onError={() => setError("无法解析图片。请确认提取的内容是有效的图片数据。")}
                onLoad={() => setError(null)}
              />
            </>
          ) : (
            <div className="text-center space-y-3 p-8">
              <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto ring-4 ring-zinc-800/50">
                <PhotoIcon className="w-8 h-8 text-zinc-600" />
              </div>
              <p className="text-zinc-500">图片将在这里显示</p>
              <p className="text-zinc-600 text-xs">自动解析 JSON, HTML, CSS 或纯文本</p>
            </div>
          )}
        </div>

        {/* AI Result Area */}
        {aiDescription && (
          <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-xl p-4 animate-fade-in">
             <div className="flex items-center gap-2 mb-2 text-indigo-300 font-semibold text-sm">
               <SparklesIcon className="w-4 h-4" />
               Gemini AI 分析结果:
             </div>
             <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
               {aiDescription}
             </p>
          </div>
        )}
      </div>
    </div>
  );
};