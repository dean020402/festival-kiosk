import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { API_BASE } from '../api';

interface PaymentResultProps {
  onDone: () => void;
}

// 토스 결제창(requestPayment)이 successUrl(/payment/success) 또는
// failUrl(/payment/fail)로 브라우저를 이동시키면 이 컴포넌트가 그 요청을 받습니다.
// 여기서 반드시 백엔드에 paymentKey/orderId/amount를 넘겨 "서버 승인"을 받아야
// 실제로 결제가 완료되고 DB(주문 테이블)에 저장됩니다.
export default function PaymentResult({ onDone }: PaymentResultProps) {
  const [status, setStatus] = useState<'loading' | 'success' | 'fail'>('loading');
  const [message, setMessage] = useState('결제를 확인하고 있어요...');

  useEffect(() => {
    const run = async () => {
      const params = new URLSearchParams(window.location.search);
      const isFailPath = window.location.pathname.startsWith('/payment/fail');

      // 사용자가 결제를 취소했거나 토스에서 결제 자체가 실패한 경우
      if (isFailPath) {
        setStatus('fail');
        setMessage(params.get('message') || '결제가 취소되었거나 실패했습니다.');
        return;
      }

      const paymentKey = params.get('paymentKey');
      const orderId = params.get('orderId');
      const amount = params.get('amount');

      if (!paymentKey || !orderId || !amount) {
        setStatus('fail');
        setMessage('결제 정보(paymentKey/orderId/amount)가 올바르지 않습니다.');
        return;
      }

      try {
        // 결제창 열기 전에 저장해둔 장바구니 내역 (TossPaymentPage.tsx에서 저장)
        const pendingItemsRaw = sessionStorage.getItem('pendingOrderItems');
        const items = pendingItemsRaw ? JSON.parse(pendingItemsRaw) : [];

        const res = await fetch(`${API_BASE}/api/order/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount: Number(amount),
            items,
          }),
        });
        const data = await res.json();

        if (data.success) {
          setStatus('success');
          setMessage('결제가 완료되었습니다!');
          sessionStorage.removeItem('pendingOrderItems');
          sessionStorage.removeItem('orderCart');
        } else {
          setStatus('fail');
          setMessage(data.message || '결제 승인에 실패했습니다.');
        }
      } catch (e) {
        console.error('결제 승인 요청 실패:', e);
        setStatus('fail');
        setMessage('서버와 통신할 수 없어 결제를 확인하지 못했습니다.');
      }
    };

    run();
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-5 bg-white text-gray-900 p-8">
      {status === 'loading' && <Loader2 className="w-14 h-14 text-gray-400 animate-spin" />}
      {status === 'success' && <CheckCircle2 className="w-16 h-16 text-emerald-500" />}
      {status === 'fail' && <XCircle className="w-16 h-16 text-red-500" />}

      <p className="text-lg font-bold text-center max-w-sm">{message}</p>

      {status !== 'loading' && (
        <button
          onClick={onDone}
          className="px-8 py-3 bg-black text-white rounded-xl font-bold active:scale-[0.98] transition-transform"
        >
          확인
        </button>
      )}
    </div>
  );
}