import { useState } from 'react';
import Header from './components/Header';
import HomeView from './components/HomeView';
import OrderView from './components/OrderView';
import TossPaymentPage from './components/TossPaymentPage';
import PaymentResult from './components/PaymentResult';
import AdminAuth from './components/adminpassward';
import AdminDashboard from './components/AdminDashboard';

type ViewType = 'home' | 'order' | 'payment' |'payment-result'| 'admin' | 'admin-dashboard';

interface CartItem {
  id: number;
  name: string;
  price: number;
  count: number;
  icon: string;
}

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>(()=>{
    const path = window.location.pathname;
    if (path.startsWith('/payment/success') || path.startsWith('/payment/fail')){
      return 'payment-result';
    }
    return 'home';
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

      {currentView === 'home' && (
        <HomeView onStartOrder={() => setCurrentView('order')} />
      )}

      {currentView === 'order' && (
        <OrderView
          onProceedToPayment={() => setCurrentView('payment')}
          onBack={() => setCurrentView('home')}
        />
      )}

      {currentView === 'payment' && (() => {
        const cartData = sessionStorage.getItem('orderCart');
        const cartItems: CartItem[] = cartData ? JSON.parse(cartData) : [];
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
              alert('결제가 완료되었습니다!');
              sessionStorage.removeItem('orderCart');
              setCurrentView('home');
            }}
            onBack={() => setCurrentView('order')}
          />
        );
      })()}
      {currentView === 'payment-result'&&(
                <PaymentResult
          onDone={() => {
            // 주소를 /로 되돌려서 새로고침해도 결제 승인 요청이 중복 호출되지 않게 함
            window.history.replaceState({}, '', '/');
            setCurrentView('home');
          }}
        />

      )}

      {currentView === 'admin' && (
        <AdminAuth
          onSuccess={() => {
            setCurrentView('admin-dashboard');
          }}
        />
      )}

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