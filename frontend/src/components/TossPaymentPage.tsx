import { useState } from 'react';
import { ChefHat, CreditCard, Utensils, Calendar } from 'lucide-react';
import { loadTossPayments } from '@tosspayments/payment-sdk';

const API_BASE = 'http://localhost:5000';

export interface OrderItem {
  id: string | number;
  name: string;
  price: number;
  quantity: number;
  icon?: string;
}

interface TossPaymentPageProps {
  orderItems?: OrderItem[];
  boothName?: string;
  onBack?: () => void;
  onPaymentSuccess?: () => void;
}

export default function TossPaymentPage({ 
  orderItems = [
    { id: 1, name: '닭갈비 볶음밥', price: 7000, quantity: 1, icon: '🍳' }
  ],
  boothName = '컴퓨터공학과 A-1 부스',
  onBack,
  onPaymentSuccess
}: TossPaymentPageProps) {
  
  const [paymentMethod, setPaymentMethod] = useState<'toss' | 'kakao' | 'bank'>('toss');
  const [loading, setLoading] = useState(false);

  const totalQuantity = orderItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = orderItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const orderTitle = orderItems.length > 0 
    ? orderItems.length === 1 
      ? orderItems[0].name 
      : `${orderItems[0].name} 외 ${orderItems.length - 1}건`
    : '주문 상품';

  // 백엔드 DB 저장 전용 공통 함수
  const saveOrderToBackend = async (orderId: string, methodText: string) => {
    const response = await fetch(`${API_BASE}/api/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        amount: totalAmount,
        orderName: orderTitle,
        items: orderItems,
        paymentMethod: methodText
      })
    });

    return await response.json();
  };

  const handlePayment = async () => {
    if (totalAmount <= 0) {
      alert('결제할 상품을 선택해주세요.');
      return;
    }

    setLoading(true);

    try {
      const order_id = `ORDER_${window.Date.now()}`;

      // 1. 현장/계좌이체 결제
      if (paymentMethod === 'bank') {
        try {
          const result = await saveOrderToBackend(order_id, '계좌이체');

          if (result.success) {
            alert('주문이 완료되었습니다! 부스에서 확인 후 안내해 드립니다.');
            onPaymentSuccess?.();
          } else {
            alert(`주문 처리 실패: ${result.message || '서버 오류가 발생했습니다.'}`);
          }
        } catch (e) {
          console.error('백엔드 서버 통신 에러:', e);
          alert('서버와 통신할 수 없습니다. 백엔드 서버 상태를 확인해주세요.');
        }
        return;
      }

      // 2. 토스 / 카카오페이 결제 처리
      // DB에 먼저 주문 내역 저장 (또는 successUrl 페이지에서 최종 저장)
      try {
        const payMethodName = paymentMethod === 'kakao' ? '카카오페이' : '토스페이';
        const saveResult = await saveOrderToBackend(order_id, payMethodName);

        if (!saveResult.success) {
          alert(`주문 생성 실패: ${saveResult.message}`);
          return;
        }
      } catch (e) {
        console.error('백엔드 DB 저장 실패:', e);
        alert('주문 정보 저장 중 서버 통신 에러가 발생했습니다.');
        return;
      }

      // DB 저장 성공 후 토스 결제창 호출
      const tossPayments = await loadTossPayments('test_ck_E92LAa5PVblK9NqzN9BB87YmpXyJ');

      sessionStorage.setItem('pendingOrderItems', JSON.stringify(orderItems));

      await tossPayments.requestPayment('카드', {
        amount: totalAmount,
        orderId: order_id,
        orderName: orderTitle,
        customerName: '축제 방문객',
        flowMode: paymentMethod === 'kakao' ? 'DIRECT' : 'DEFAULT',
        easyPay: paymentMethod === 'kakao' ? 'KAKAOPAY' : undefined,
        successUrl: `${window.location.origin}?payment=success`,
        failUrl: `${window.location.origin}?payment=fail`,
      });

      onPaymentSuccess?.();

    } catch (error: unknown) {
      console.error('결제 에러:', error);
      if (typeof error === 'object' && error !== null) {
        const err = error as { code?: string; message?: string };
        if (err.code !== 'USER_CANCEL') {
          alert(`결제 오류: ${err.message || '오류가 발생했습니다.'}`);
        }
      } else {
        alert('결제 오류가 발생했습니다.');
      }
    } finally {
      setLoading(false);
    }
};

// ... (이하 JSX 렌더링 코드)
return (
    // 전체 영역을 화면에 맞추고, 전체 스크롤(overflow-y-auto)이 가능하도록 변경
    <div className="w-full min-h-screen bg-[#f4f5f7] text-gray-900 font-sans p-4 md:p-8 flex flex-col justify-between overflow-y-auto">
      
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 max-w-6xl mx-auto w-full my-auto">
        
        {/* 좌측: 부스 정보 및 주문 내역 */}
        <div className="md:col-span-6 flex flex-col gap-4">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-700">
                <ChefHat className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-base">🎪 대학 축제 부스</p>
                <p className="text-xs text-gray-400 mt-0.5">{boothName} · 즉시 조리</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-extrabold text-lg text-gray-900">{totalAmount.toLocaleString()}원</p>
              <p className="text-xs text-gray-400">결제 예정금액</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <h3 className="font-bold text-base">주문 내역</h3>
              <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                총 {totalQuantity}개
              </span>
            </div>

            {/* 주문 목록 영역 (최대 높이 제한 후 자체 스크롤) */}
            <div className="space-y-4 my-4 max-h-[260px] overflow-y-auto pr-2">
              {orderItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-none">
                  <div className="flex items-center gap-3.5">
                    <span className="text-2xl">{item.icon || '🍱'}</span>
                    <div>
                      <p className="font-bold text-sm text-gray-800">{item.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {item.price.toLocaleString()}원 × {item.quantity}개
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-sm text-gray-900">
                    {(item.price * item.quantity).toLocaleString()}원
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-gray-100">
              <span className="font-bold text-sm text-gray-600">총 결제금액</span>
              <span className="font-extrabold text-xl text-gray-900">
                {totalAmount.toLocaleString()}원
              </span>
            </div>
          </div>
        </div>

        {/* 우측: 결제 수단 및 결제 버튼 */}
        <div className="md:col-span-6 flex flex-col justify-between gap-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-3">
            <h3 className="font-bold text-base mb-3">결제 수단 선택</h3>

            <label
              onClick={() => setPaymentMethod('toss')}
              className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${
                paymentMethod === 'toss' ? 'border-black bg-gray-50/80' : 'border-gray-100'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-8 bg-blue-500 text-white rounded-lg flex items-center justify-center font-bold">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-sm">토스페이 / 카드결제</p>
                  <p className="text-xs text-gray-400">토스 결제창 호출</p>
                </div>
              </div>
              <input type="radio" checked={paymentMethod === 'toss'} readOnly className="w-5 h-5 accent-black" />
            </label>

            <label
              onClick={() => setPaymentMethod('kakao')}
              className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${
                paymentMethod === 'kakao' ? 'border-black bg-gray-50/80' : 'border-gray-100'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-8 bg-[#FEE500] text-[#191919] rounded-lg flex items-center justify-center text-xs font-black">
                  Talk
                </div>
                <div>
                  <p className="font-bold text-sm">카카오페이</p>
                  <p className="text-xs text-gray-400">카카오 간편결제</p>
                </div>
              </div>
              <input type="radio" checked={paymentMethod === 'kakao'} readOnly className="w-5 h-5 accent-black" />
            </label>

            <label
              onClick={() => setPaymentMethod('bank')}
              className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${
                paymentMethod === 'bank' ? 'border-black bg-gray-50/80' : 'border-gray-100'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-8 bg-gray-200 text-gray-700 rounded-lg flex items-center justify-center text-sm font-bold">
                  🏦
                </div>
                <div>
                  <p className="font-bold text-sm">계좌이체 / 현금</p>
                  <p className="text-xs text-gray-400">부스 직접 전달</p>
                </div>
              </div>
              <input type="radio" checked={paymentMethod === 'bank'} readOnly className="w-5 h-5 accent-black" />
            </label>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-2">
            <div className="flex justify-between text-xs text-gray-600">
              <span>총 주문 수량</span>
              <span className="font-semibold text-gray-900">{totalQuantity}개</span>
            </div>
            <div className="flex justify-between text-xs text-gray-600">
              <span>수령 방식</span>
              <span className="font-semibold text-gray-900">현장 수령 (무료)</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-100 font-bold">
              <span className="text-sm text-gray-700">최종 결제금액</span>
              <span className="text-xl font-black text-gray-900">{totalAmount.toLocaleString()}원</span>
            </div>
          </div>

          {/* 결제하기 버튼 */}
          <button 
            onClick={handlePayment}
            disabled={loading || totalAmount === 0}
            className="w-full py-4 bg-[#111318] hover:bg-black text-white font-extrabold text-base rounded-2xl shadow-lg flex items-center justify-center gap-3 transition-transform active:scale-[0.98] cursor-pointer disabled:bg-gray-400"
          >
            <CreditCard className="w-5 h-5" /> 
            {loading ? '처리 중...' : `${totalAmount.toLocaleString()}원 결제하기`}
          </button>
        </div>
      </div>

      {/* 하단 버튼 영역 */}
      <footer className="pt-6 border-t border-gray-200 flex justify-around text-xs text-gray-400 mt-6">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-900 font-bold cursor-pointer">
          <Utensils className="w-4 h-4" />
          <span className="text-sm">메뉴 선택으로 돌아가기</span>
        </button>
        <button className="flex items-center gap-2 hover:text-gray-700 cursor-pointer">
          <Calendar className="w-4 h-4" />
          <span className="text-sm">사전예약 내역</span>
        </button>
      </footer>
    </div>
  );
}