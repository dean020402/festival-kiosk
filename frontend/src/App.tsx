import { useState } from 'react';
import Header from './components/Header';
import HomeView from './components/HomeView';
import OrderView from './components/OrderView';
import TossPaymentPage from './components/TossPaymentPage';
import AdminAuth from './components/adminpassward';
import AdminDashboard from './components/AdminDashboard';
import PreReservation from './components/PreREservation';
import Odernumber from './components/Odernumber';

type ViewType = 'home' | 'order' | 'payment' | 'admin' | 'admin-dashboard' | 'PreREservation' | 'Odernumber';

interface CartItem {
  id: number;
  name: string;
  price: number;
  count: number;
  icon: string;
}

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('home');
  // 완료 화면(Odernumber)에 전달할 주문 정보 상태
  const [lastOrderInfo, setLastOrderInfo] = useState<{
    orderNumber: number;
    totalAmount: number;
  }>({
    orderNumber: 26,
    totalAmount: 7000,
  });

  const handleAdminAccess = () => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      setCurrentView('admin-dashboard');
    } else {
      setCurrentView('admin');
    }
  };

  return (
    <div className="fixed inset-0 w-full h-[100dvh] flex flex-col bg-black overflow-hidden font-sans select-none">
      <Header
        currentView={currentView}
        setCurrentView={(view) => {
          if (view === 'admin') handleAdminAccess();
          else setCurrentView(view);
        }}
      />

      {/* 1. 홈 화면 */}
      {currentView === 'home' && (
        <HomeView onStartOrder={() => setCurrentView('order')} />
      )}

      {/* 2. 일반 주문 화면 */}
      {currentView === 'order' && (
        <OrderView
          onProceedToPayment={() => setCurrentView('payment')}
          onBack={() => setCurrentView('home')}
          onPreOrder={()=> setCurrentView('PreREservation')}
        />
      )}

      {/* 3. 결제 화면 */}
    {currentView === 'payment' && (() => {
  const cartData = sessionStorage.getItem('orderCart');
  const cartItems: CartItem[] = cartData ? JSON.parse(cartData) : [];
  
  // 총 금액 계산 (장바구니가 비어있지 않으면 총액, 비어있으면 기본값 계산)
  const total = cartItems.reduce((acc, item) => acc + item.price * item.count, 0);

  return (
    <TossPaymentPage
      orderItems={cartItems.map((item: CartItem) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.count,
        icon: item.icon,
      }))}
      onPaymentSuccess={() => {
        // 1. 대기번호 및 최종 주문정보 상태 먼저 세팅
        setLastOrderInfo({
          orderNumber: Math.floor(Math.random() * 80) + 10, // 대기번호 생성
          totalAmount: total > 0 ? total : 7000,
        });

        // 2. 장바구니 세션 스토리지 비우기
        sessionStorage.removeItem('orderCart');

        // 3. 주문 대기번호 화면으로 이동
        setCurrentView('Odernumber');
      }}
      onBack={() => setCurrentView('order')}
    />
  );
})()}

      {/* 4. 사전예약 화면 */}
      {currentView === 'PreREservation' && (
        <PreReservation
          onNavigateHome={() => setCurrentView('home')}
          onNavigateAdmin={handleAdminAccess}
          onTabChange={(tab) => {
            if (tab === 'order') setCurrentView('order');
            else if (tab === 'reservation') setCurrentView('PreREservation');
          }}
          onSubmitReservation={(data) => {
            console.log('사전예약 데이터:', data);
            // 사전예약 완료 후 주문완료/대기번호 화면으로 이동
            setLastOrderInfo({
              orderNumber: Math.floor(Math.random() * 80) + 10,
              totalAmount: 7000,
            });
            setCurrentView('Odernumber');
          }}
        />
      )}

      {/* 5. 결제 완료 / 대기번호 화면 */}
      {currentView === 'Odernumber' && (
        <Odernumber
          orderNumber={lastOrderInfo.orderNumber}
          totalAmount={lastOrderInfo.totalAmount}
          onNewOrder={() => setCurrentView('order')}
          onNavigateHome={() => setCurrentView('home')}
          onNavigateAdmin={handleAdminAccess}
          onTabChange={(tab) => {
            if (tab === 'order') setCurrentView('order');
            else if (tab === 'reservation') setCurrentView('PreREservation');
          }}
        />
      )}

      {/* 6. 관리자 인증 */}
      {currentView === 'admin' && (
        <AdminAuth
          onSuccess={() => {
            setCurrentView('admin-dashboard');
          }}
        />
      )}

      {/* 7. 관리자 대시보드 */}
      {currentView === 'admin-dashboard' && (
        <AdminDashboard
          onLogout={() => {
            localStorage.removeItem('adminToken');
            setCurrentView('home');
          }}
          onBackToHome={() => setCurrentView('home')}
        />
      )}
    </div>
  );
}