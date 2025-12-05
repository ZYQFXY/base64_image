import React from 'react';
import { Base64Converter } from './components/Base64Converter';
import { CodeBracketIcon } from './components/Icons';

const App: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8 bg-[url('https://picsum.photos/1920/1080?blur=10')] bg-cover bg-center bg-no-repeat bg-fixed relative">
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-zinc-950/90 z-0"></div>

      <div className="relative z-10 w-full max-w-6xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-500/20 rounded-2xl ring-1 ring-indigo-500/50 mb-2">
            <CodeBracketIcon className="w-8 h-8 text-indigo-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 to-indigo-400">
            Base64 图片转换器
          </h1>
          <p className="text-zinc-400 max-w-2xl mx-auto text-lg">
            即时将 Base64 编码字符串转换为可视图片。支持预览、下载以及 AI 内容分析。
          </p>
        </div>

        {/* Main Content */}
        <main>
          <Base64Converter />
        </main>

        {/* Footer */}
        <footer className="text-center text-zinc-600 text-sm pt-8">
          <p>&copy; {new Date().getFullYear()} Base64 Converter Tool. Powered by React & Gemini.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;