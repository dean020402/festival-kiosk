import React, { useState } from 'react';
import {  
  Utensils, 
  Calendar, 
  Bell, 
  Check, 
  Minus, 
  Plus 
} from 'lucide-react';

interface DateOption {
  dayOfWeek: string;
  dateStr: string;
}

interface TimeSlot {
  time: string;
  isClosed?: boolean;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
}

const DATES: DateOption[] = [
  { dayOfWeek: '토', dateStr: '6월 21일 (토)' },
  { dayOfWeek: '일', dateStr: '6월 22일 (일)' },
];

const TIME_SLOTS: TimeSlot[] = [
  { time: '15:00' },
  { time: '15:30' },
  { time: '16:00', isClosed: true },
  { time: '16:30' },
  { time: '17:00' },
  { time: '17:30', isClosed: true },
  { time: '18:00' },
  { time: '18:30' },
];

const MENU_ITEMS: MenuItem[] = [
  { id: 'dakgalbi', name: '크라페', price: 4500 },
];

interface PreReservationProps {
  onNavigateHome?: () => void;
  onNavigateAdmin?: () => void;
  onTabChange?: (tab: 'order' | 'reservation') => void;
  onSubmitReservation?: (data: { date: string; time: string; items: Record<string, number> }) => void;
}

export default function PreReservation({
  onTabChange,
  onSubmitReservation,
}: PreReservationProps) {
  const [selectedDateIdx, setSelectedDateIdx] = useState<number | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const totalQty = Object.values(quantities).reduce((a: number, b: number) => a + b, 0);
  const selectedDate = selectedDateIdx !== null ? DATES[selectedDateIdx] : null;

  const menuSummary = Object.entries(quantities)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const item = MENU_ITEMS.find((m) => m.id === id);
      return `${item?.name} x${qty}`;
    })
    .join(', ');

  const canReserve = Boolean(selectedDate && selectedTime && totalQty > 0);

  const updateQty = (id: string, delta: number) => {
    setQuantities((prev) => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [id]: next };
    });
  };

  const handleReserve = () => {
    if (!canReserve || !selectedDate || !selectedTime) return;
    onSubmitReservation?.({
      date: selectedDate.dateStr,
      time: selectedTime,
      items: quantities,
    });
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#FAF8F5] text-gray-800 select-none">
      {/* 1. 최상단 GNB */}
      


      {/* 3. 본문 2컬럼 레이아웃 */}
      <div className="flex-1 overflow-y-auto p-6 grid grid-cols-12 gap-6 max-w-7xl mx-auto w-full">
        {/* 좌측: 예약 폼 영역 (8컬럼) */}
        <div className="col-span-8 flex flex-col gap-6">
          {/* STEP 1: 날짜 선택 */}
          <div className="grid grid-cols-2 gap-4">
            {DATES.map((item, idx) => {
              const isSelected = selectedDateIdx === idx;
              return (
                <button
                  key={item.dateStr}
                  onClick={() => setSelectedDateIdx(idx)}
                  className={`flex flex-col items-center justify-center py-6 rounded-2xl border transition-all ${
                    isSelected
                      ? 'border-black bg-white ring-2 ring-black/5 shadow-sm'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <span className="text-2xl font-extrabold text-gray-900 mb-1">{item.dayOfWeek}</span>
                  <span className="text-xs font-semibold text-gray-500">{item.dateStr}</span>
                </button>
              );
            })}
          </div>

          {/* STEP 2: 수령 시간 선택 */}
          <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <span className="w-6 h-6 rounded-full bg-black text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h3 className="font-bold text-base text-gray-900">수령 시간 선택</h3>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {TIME_SLOTS.map((slot) => {
                const isSelected = selectedTime === slot.time;
                const isClosed = slot.isClosed;

                return (
                  <button
                    key={slot.time}
                    disabled={isClosed}
                    onClick={() => setSelectedTime(slot.time)}
                    className={`py-4 px-2 rounded-xl border text-center transition-all flex flex-col items-center justify-center ${
                      isClosed
                        ? 'bg-gray-100 border-gray-100 text-gray-400 cursor-not-allowed'
                        : isSelected
                        ? 'bg-black border-black text-white font-bold shadow-sm'
                        : 'bg-white border-gray-200 text-gray-800 font-semibold hover:border-gray-300'
                    }`}
                  >
                    <span className="text-sm">{slot.time}</span>
                    {isClosed && <span className="text-[10px] text-gray-400 mt-0.5">마감</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 3: 메뉴 및 수량 선택 */}
          <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <span className="w-6 h-6 rounded-full bg-black text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
              <h3 className="font-bold text-base text-gray-900">메뉴 및 수량 선택</h3>
            </div>

            <div className="space-y-3">
              {MENU_ITEMS.map((menu) => {
                const qty = quantities[menu.id] || 0;
                const isChecked = qty > 0;

                return (
                  <div
                    key={menu.id}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      isChecked ? 'border-gray-300 bg-gray-50/50' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                          isChecked ? 'border-black bg-black text-white' : 'border-gray-300 bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>

                      <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-xl shrink-0">
                        🍳
                      </div>

                      <div>
                        <h4 className="font-bold text-sm text-gray-900">{menu.name}</h4>
                        <p className="text-xs text-gray-400 font-medium">
                          {menu.price.toLocaleString()}원 / 1개
                        </p>
                      </div>
                    </div>

                    {/* 수량 수증 버튼 */}
                    <div className="flex items-center gap-3 bg-gray-100/80 p-1 rounded-lg">
                      <button
                        onClick={() => updateQty(menu.id, -1)}
                        className="w-7 h-7 rounded-md bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-bold text-sm text-gray-800">{qty}</span>
                      <button
                        onClick={() => updateQty(menu.id, 1)}
                        className="w-7 h-7 rounded-md bg-gray-300 flex items-center justify-center text-gray-700 hover:bg-gray-400 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 우측: 예약 요약 카드 (4컬럼) */}
        <div className="col-span-4">
          <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-sm sticky top-0 flex flex-col">
            <h3 className="font-extrabold text-lg text-gray-900 mb-6">예약 요약</h3>

            <div className="space-y-4 text-sm mb-6">
              <div className="flex justify-between items-center">
                <span className="text-gray-400 font-medium">날짜</span>
                <span className="font-bold text-gray-800">{selectedDate ? selectedDate.dateStr : '—'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400 font-medium">수령 시간</span>
                <span className="font-bold text-gray-800">{selectedTime || '—'}</span>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <span className="text-gray-400 font-medium block mb-1">선택 메뉴</span>
                <p className={`font-semibold text-xs ${menuSummary ? 'text-gray-800' : 'text-gray-400'}`}>
                  {menuSummary || '미선택'}
                </p>
              </div>
            </div>

            {/* 알림 안내 바 */}
            <div className="bg-gray-100/80 rounded-xl p-3 flex items-center gap-2.5 mb-6">
              <Bell className="w-4 h-4 text-gray-600 shrink-0" />
              <p className="text-[11px] text-gray-500 font-medium leading-tight">
                수령 5분 전 카카오톡으로 알림을 보내드립니다
              </p>
            </div>

            {/* 제출 버튼 */}
            <button
              disabled={!canReserve}
              onClick={handleReserve}
              className={`w-full py-3.5 rounded-xl font-bold text-sm mb-2 transition-all ${
                canReserve
                  ? 'bg-black text-white hover:bg-gray-800 shadow-sm cursor-pointer'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              사전 예약하기
            </button>
            <p className="text-[11px] text-gray-400 text-center mb-6 font-medium">
              결제는 현장에서 진행됩니다
            </p>

            {/* 유의사항 리스트 */}
            <div className="space-y-2 border-t border-gray-100 pt-4 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>예약 후 수령시간 변경 불가</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>취소는 수령 30분 전까지</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>연락처는 알림 외 사용 안함</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. 하단 탭 바 */}
      <footer className="border-t border-gray-200/80 bg-white py-3 px-12 flex justify-around items-center shrink-0">
        <button
          onClick={() => onTabChange?.('order')}
          className="flex flex-col items-center gap-1 text-gray-400 hover:text-gray-600 transition-colors text-xs"
        >
          <Utensils className="w-5 h-5" />
          <span>주문하기</span>
        </button>
        <button
          onClick={() => onTabChange?.('reservation')}
          className="flex flex-col items-center gap-1 text-black font-bold text-xs"
        >
          <Calendar className="w-5 h-5" />
          <span>사전예약</span>
          <div className="w-1 h-1 rounded-full bg-black mt-0.5" />
        </button>
      </footer>
    </div>
  );
}