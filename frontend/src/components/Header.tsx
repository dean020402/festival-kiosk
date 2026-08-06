import React, { useState, useEffect } from 'react';
import { Utensils, Settings, Home, } from 'lucide-react';

interface HeaderProps {
  currentView: 'home' | 'order' | 'payment' | 'admin' | 'admin-dashboard' | 'PreREservation' | 'Odernumber';
  setCurrentView: (view: 'home' | 'order' | 'payment' | 'admin' | 'admin-dashboard' | 'PreREservation' | 'Odernumber') => void;
}

export default function Header({ currentView, setCurrentView }: HeaderProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <header className="flex justify-between items-center px-6 py-2 bg-white border-b text-gray-800">
      {/* 로고 영역 (클릭 시 홈으로 이동) */}
      <div 
        className="flex items-center space-x-3 cursor-pointer"
        onClick={() => setCurrentView('home')}
      >
        <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center text-white">
          <Utensils size={20} />
        </div>
        <div>
          <h1 className="!font-medium !text-black flex items-center gap-1">
            화염무술부
          </h1>
          <p className="text-xs text-gray-500">
            27년 소축제
          </p>
        </div>
      </div>

      {/* 우측 메뉴 영역 */}
      <div className="flex items-center space-x-4 text-sm text-gray-600">
        
        {/* 💡 조건문({currentView === 'home'})을 제거하여 항상 노출되도록 수정 */}
        <button
          onClick={() => setCurrentView('home')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
            currentView === 'home'
              ? 'bg-black text-white font-bold'
              : 'text-gray-600 hover:text-black hover:bg-gray-100'
          }`}
        >
          <Home size={16} /> 처음으로
        </button>

        {/* 💡 헤더에서도 바로 사전예약으로 이동할 수 있도록 버튼 추가 */}

        {/* 관리자 버튼 */}
        <button
          onClick={() => setCurrentView('admin')}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all ${
            currentView === 'admin' || currentView === 'admin-dashboard'
              ? 'bg-black text-white font-bold'
              : 'text-gray-600 hover:text-black hover:bg-gray-100'
          }`}
        >
          <Settings size={16} /> 관리자
        </button>

        {/* 현재 시간 / 상태 표시 */}
        <div className="flex items-center gap-1.5 bg-gray-100 px-3 py-1 rounded-full text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          <span>운영중</span>
          <span className="text-gray-500 font-mono">{formattedTime}</span>
        </div>
      </div>
    </header>
  );
}