import { useState } from 'react';
import { Calendar } from 'lucide-react'; // 아이콘 import

// 1. App.tsx와 연결하기 위한 Props 정의
interface OrderViewProps {
  onProceedToPayment?: () => void;
  onBack?: () => void;
  onPreOrder?: () => void; // 사전예약 클릭 시 실행할 함수 (선택 사항)
}

// 2. 타입 정의
interface MenuItem {
  id: number;
  name: string;
  price: number;
  desc: string;
  tag: string | null;
  icon: string;
}

interface CartItem extends MenuItem {
  count: number;
}

// 3. 메뉴 데이터
const MENU_DATA: MenuItem[] = [
  { id: 1, name: '크레페', price: 4500, desc: '연습용', tag: '인기', icon: '🥞' },
  { id: 2, name: '미정', price: 0, desc: '미정', tag: null, icon: '❌' },
  { id: 3, name: '미정', price: 0, desc: '미정', tag: null, icon: '❌' },
  { id: 4, name: '미정', price: 0, desc: '미정', tag: null, icon: '❌' },
  { id: 5, name: '미정', price: 0, desc: '미정', tag: null, icon: '❌' },
  { id: 6, name: '미정', price: 0, desc: '미정', tag: null, icon: '❌' },
];

export default function OrderView({ onProceedToPayment, onBack, onPreOrder }: OrderViewProps) {
  const [cart, setCart] = useState<CartItem[]>([]);

  // 장바구니 추가 함수
  const addToCart = (menu: MenuItem) => {
    setCart((prev) => {
      const exists = prev.find((item) => item.id === menu.id);
      if (exists) {
        return prev.map((item) =>
          item.id === menu.id ? { ...item, count: item.count + 1 } : item
        );
      }
      return [...prev, { ...menu, count: 1 }];
    });
  };

  // 장바구니 수량 감량 함수
  const removeFromCart = (id: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, count: item.count - 1 } : item))
        .filter((item) => item.count > 0)
    );
  };

  // 총 금액 계산
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.count, 0);

  return (
    <div className="flex-1 bg-[#121316] text-white p-4 overflow-y-auto flex flex-col justify-between">
      <div>
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={onBack} className="text-gray-400 hover:text-white text-sm">
            ← 뒤로가기
          </button>
          <h1 className="text-lg font-bold">메뉴 선택</h1>
        </div>

        {/* MENU_DATA를 이용한 메뉴 카드 리스트 */}
        <div className="grid grid-cols-2 gap-4">
          {MENU_DATA.map((menu) => (
            <div key={menu.id} className="bg-[#1c1e24] p-4 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-3xl">{menu.icon}</span>
                  {menu.tag && (
                    <span className="bg-amber-500/20 text-amber-400 text-xs px-2 py-0.5 rounded-full font-bold">
                      {menu.tag}
                    </span>
                  )}
                </div>
                <p className="font-bold">{menu.name}</p>
                <p className="text-xs text-gray-400">{menu.desc}</p>
                <p className="text-sm font-semibold mt-1">{menu.price.toLocaleString()}원</p>
              </div>

              {/* 담기 버튼 */}
              <button
                onClick={() => addToCart(menu)}
                className="mt-4 w-full py-2 bg-[#2a2d36] hover:bg-[#353945] rounded-xl text-xs font-bold transition-colors"
              >
                + 담기
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 하단 장바구니 요약 영역 */}
      <div className="mt-6 bg-[#1c1e24] p-4 rounded-2xl border border-gray-800">
        <div className="space-y-2 mb-4 max-h-32 overflow-y-auto">
          {cart.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-2">장바구니가 비어있습니다</p>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="flex justify-between items-center text-xs">
                <span>{item.name} × {item.count}</span>
                <div className="flex items-center gap-2">
                  <span>{(item.price * item.count).toLocaleString()}원</span>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-red-400 font-bold px-1"
                  >
                    -
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-between items-center mb-4 pt-2 border-t border-gray-800">
          <span className="text-gray-400 text-sm">총 결제 금액</span>
          <span className="text-xl font-bold text-emerald-400">
            {totalPrice.toLocaleString()}원
          </span>
        </div>

        {/* 사전예약 버튼과 결제하기 버튼 배치 */}
        <div className="flex items-center gap-4">
          <button
            onClick={onPreOrder}
            className="flex flex-col items-center text-gray-400 text-xs gap-1 hover:text-gray-200 cursor-pointer transition-colors px-2"
          >
            <Calendar size={28} />
            <span>사전예약</span>
          </button>

          <button
            onClick={() => {
              if (cart.length > 0) {
                sessionStorage.setItem('orderCart', JSON.stringify(cart));
                onProceedToPayment?.();
              }
            }}
            disabled={cart.length === 0}
            className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-black font-bold rounded-xl transition-all"
          >
            결제하기
          </button>
        </div>
      </div>
    </div>
  );
}