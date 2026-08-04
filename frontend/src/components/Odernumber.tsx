import React from 'react';
import { 
  Home, 
  Settings, 
  CheckCircle2, 
  MessageSquare, 
  Utensils, 
  Calendar 
} from 'lucide-react';

interface OdernumberProps {
  orderNumber?: number;
  totalAmount?: number;
  paymentMethod?: string;
  onNewOrder?: () => void;
  onNavigateHome?: () => void;
  onNavigateAdmin?: () => void;
  onTabChange?: (tab: 'order' | 'reservation') => void;
}

export default function Odernumber({
  orderNumber = 26,
  totalAmount = 7000,
  paymentMethod = 'Toss Payments',
  onNewOrder,
  onNavigateHome,
  onNavigateAdmin,
  onTabChange,
}: OdernumberProps) {
  return (
    <div className="flex flex-col h-screen w-full bg-[#FAF8F5] text-gray-800 select-none">
      {/* 상단 GNB 헤더 */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-200/60 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white">
            <Utensils className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1 font-bold text-base text-gray-900">
              <span>🎪</span>
              <span>대학 축제 부스</span>
            </div>
            <p className="text-xs text-gray-400">컴퓨터공학과 · A-1 부스</p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm text-gray-600 font-medium">
          <button 
            onClick={onNavigateHome}
            className="flex items-center gap-1.5 hover:text-black transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>처음으로</span>
          </button>
          <button 
            onClick={onNavigateAdmin}
            className="flex items-center gap-1.5 hover:text-black transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span>관리자</span>
          </button>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-gray-600">운영중</span>
            <span className="text-gray-400 font-mono text-xs ml-0.5">14:38</span>
          </div>
        </div>
      </header>

      {/* 중앙 메인 콘텐츠 */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 -mt-4">
        {/* 체크 아이콘 */}
        <div className="w-20 h-20 rounded-full bg-emerald-100/70 flex items-center justify-center mb-5 text-emerald-500">
          <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
        </div>

        {/* 결제 완료 및 대기 번호 */}
        <p className="text-gray-400 font-medium text-sm mb-1">결제 완료!</p>
        <div className="text-center mb-6">
          <h1 className="text-7xl font-extrabold tracking-tight text-black leading-none mb-1">
            {orderNumber}
          </h1>
          <span className="text-xl font-bold text-gray-900">번</span>
        </div>

        {/* 카카오톡 알림 안내 박스 */}
        <div className="bg-[#EBECEE]/80 border border-gray-200/80 rounded-2xl p-4 max-w-sm w-full mb-6 flex items-start gap-3">
          <MessageSquare className="w-5 h-5 text-gray-700 mt-0.5 shrink-0" />
          <div>
            <h4 className="font-bold text-sm text-gray-900 mb-0.5">카카오톡 발송됨</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              "예약번호 {orderNumber}번입니다. 음식이 완성되면 다시 알림을 보내드릴게요!"
            </p>
          </div>
        </div>

        {/* 결제 정보 */}
        <p className="text-xs text-gray-400 mb-6">
          결제금액 <strong className="text-gray-800 font-bold">{totalAmount.toLocaleString()}원</strong> · {paymentMethod}
        </p>

        {/* 새 주문하기 버튼 */}
        <button
          onClick={onNewOrder}
          className="bg-black hover:bg-gray-800 active:scale-95 text-white font-semibold px-8 py-3 rounded-full text-sm transition-all shadow-sm"
        >
          새 주문하기
        </button>
      </main>

      {/* 하단 탭 바 */}
      <footer className="border-t border-gray-200/80 bg-white py-3 px-12 flex justify-around items-center">
        <button 
          onClick={() => onTabChange?.('order')}
          className="flex flex-col items-center gap-1 text-black font-bold text-xs"
        >
          <Utensils className="w-5 h-5" />
          <span>주문하기</span>
          <div className="w-1 h-1 rounded-full bg-black mt-0.5" />
        </button>
        <button 
          onClick={() => onTabChange?.('reservation')}
          className="flex flex-col items-center gap-1 text-gray-400 hover:text-gray-600 transition-colors text-xs"
        >
          <Calendar className="w-5 h-5" />
          <span>사전예약</span>
        </button>
      </footer>
    </div>
  );
}