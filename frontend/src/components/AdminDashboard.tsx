import { useState, useEffect } from 'react';
import { API_BASE } from '../api';
import { 
  Users, 
  ChefHat, 
  Package, 
  TrendingUp, 
  ArrowLeft, 
  Home, 
  MessageSquare 
} from 'lucide-react';

// 주문 데이터 개별 아이템 타입
export interface OrderItem {
  name: string;
  count: number;
  icon: string;
}

// 주문 전체 타입
export interface Order {
  id: number;
  orderNumber: number;
  status: '대기중' | '조리중' | '수령가능' | '수령완료';
  items: OrderItem[];
  totalPrice: number;
  kakaoSent?: boolean;
  time: string;
  phone: string;
}

interface AdminDashboardProps {
  orders?: Order[]; // 상위(결제완료 후)에서 넘어오는 실시간 주문 데이터
  onStatusChange?: (orderId: number, nextStatus: Order['status']) => void;
  onCancelOrder?: (orderId: number) => void;
  onLogout?: () => void;
  onBackToHome?: () => void;
}

// 부모에게 전달받은 orders가 없을 경우를 대비한 Mock 데이터

interface DbOrderItem {
  menu_id: number | null;
  quantity: number;
  name: string | null;
  image_url: string | null;
}

interface DbOrderRow {
  order_id: string;
  phone_number: string;
  total_amount: number;
  order_status: string;
  created_at: string;
  payment_method: string;
  items: DbOrderItem[];
}

// DB 응답 → Order 타입 매핑 함수
function mapDbOrdersToOrderType(dbOrders: DbOrderRow[]): Order[] {
  const statusMap: Record<string, Order['status']> = {
    '결제가 완료 되었습니다': '대기중',
  };

  return dbOrders.map((row, index) => ({
    id: index,
    orderNumber: index + 1, // ⚠️ DB에 대기번호 컬럼이 없어 임시로 순번 사용
    status: statusMap[row.order_status] || '대기중',
    items: (row.items || [])
      .filter((it) => it.menu_id !== null)
      .map((it) => ({
        name: it.name || `메뉴 #${it.menu_id}`,
        count: it.quantity,
        icon: '🍱',
      })),
    totalPrice: Number(row.total_amount),
    time: new Date(row.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    phone: row.phone_number || '010-0000-0000',
  }));
}

export default function AdminDashboard({
  orders: externalOrders,
  onStatusChange,
  onCancelOrder,
  onLogout,
  onBackToHome
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'stats'>('orders');

  // 외부에서 전달된 orders가 없으면 internalState를 기본값으로 사용
  const [internalOrders, setInternalOrders] = useState<Order[]>([]);

  // ✅ DB에서 실제 주문 목록 가져오기 (5초마다 폴링)
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/admin/orders`);
        const data = await res.json();
        if (data.success) {
          setInternalOrders(mapDbOrdersToOrderType(data.orders));
        }
      } catch (e) {
        console.error('주문 목록 조회 실패:', e);
      }
    };
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  // 현재 사용할 주문 데이터 (부모 전달값 우선)
  const currentOrders = externalOrders || internalOrders;

  // 상태 변경 핸들러
  const handleStatusChange = (id: number, nextStatus: Order['status']) => {
    if (onStatusChange) {
      onStatusChange(id, nextStatus);
    } else {
      setInternalOrders((prev) =>
        prev.map((order) => (order.id === id ? { ...order, status: nextStatus } : order))
      );
    }
  };

  // 주문 취소 핸들러
  const handleCancel = (id: number) => {
    if (onCancelOrder) {
      onCancelOrder(id);
    } else {
      setInternalOrders((prev) => prev.filter((order) => order.id !== id));
    }
  };

  // -------------------------------------------------------------
  // 동적 통계 데이터 즉시 계산 (currentOrders 변경 시 자동 갱신)
  // -------------------------------------------------------------
  const waitingCount = currentOrders.filter((o) => o.status === '대기중').length;
  const cookingCount = currentOrders.filter((o) => o.status === '조리중').length;
  const totalOrderCount = currentOrders.length;
  const totalRevenue = currentOrders.reduce((sum, o) => sum + o.totalPrice, 0);

  return (
    <div className="min-h-screen bg-[#121316] text-white font-sans p-4 md:p-6 max-w-7xl mx-auto rounded-3xl my-4">
      
      {/* 서브 네비게이션 헤더 (공통 GNB 헤더 아래 배치용) */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-800/80">
        <div className="flex items-center gap-4">
          {onBackToHome && (
            <button 
              onClick={onBackToHome}
              className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> 처음으로 돌아가기
            </button>
          )}
          <div className="h-4 w-[1px] bg-gray-700" />
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Home className="w-5 h-5 text-gray-300" /> 관리자 대시보드
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {onLogout && (
            <button
              onClick={onLogout}
              className="px-3 py-2 text-xs text-gray-300 bg-[#1f222a] border border-gray-700 rounded-full hover:bg-[#272b36] transition-colors"
            >
              로그아웃
            </button>
          )}
          <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            실시간 연동 중
          </div>
        </div>
      </div>

      {/* 동적 집계 요약 카드 4종 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-[#1c1e24] p-4 rounded-2xl flex items-center gap-4 border border-gray-800/50">
          <div className="p-3 bg-purple-500/10 rounded-xl text-purple-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">대기 인원</p>
            <p className="text-2xl font-bold">{waitingCount}명</p>
          </div>
        </div>

        <div className="bg-[#1c1e24] p-4 rounded-2xl flex items-center gap-4 border border-gray-800/50">
          <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">조리중</p>
            <p className="text-2xl font-bold">{cookingCount}건</p>
          </div>
        </div>

        <div className="bg-[#1c1e24] p-4 rounded-2xl flex items-center gap-4 border border-gray-800/50">
          <div className="p-3 bg-white/5 rounded-xl text-gray-300">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">총 주문</p>
            <p className="text-2xl font-bold">{totalOrderCount}건</p>
          </div>
        </div>

        <div className="bg-[#1c1e24] p-4 rounded-2xl flex items-center gap-4 border border-gray-800/50">
          <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">총 매출</p>
            <p className="text-2xl font-bold">{totalRevenue.toLocaleString()}원</p>
          </div>
        </div>
      </div>

      {/* 탭 네비게이션 */}
      <div className="grid grid-cols-2 bg-[#1c1e24] p-1 rounded-xl mb-6 text-sm font-medium text-center">
        <button
          onClick={() => setActiveTab('orders')}
          className={`py-2.5 rounded-lg transition-all cursor-pointer ${
            activeTab === 'orders' ? 'bg-[#2a2d36] text-white font-semibold' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          주문 현황 ({currentOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`py-2.5 rounded-lg transition-all cursor-pointer ${
            activeTab === 'stats' ? 'bg-[#2a2d36] text-white font-semibold' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          매출 통계
        </button>
      </div>

      {/* 주문 목록 영역 */}
      {activeTab === 'orders' ? (
        <div className="space-y-4">
          {currentOrders.length === 0 ? (
            <div className="text-center py-16 bg-[#1a1c23] rounded-2xl border border-gray-800 text-gray-500">
              현재 접수된 주문이 없습니다.
            </div>
          ) : (
            currentOrders.map((order) => (
              <div key={order.id} className="bg-[#1a1c23] border border-gray-800/80 rounded-2xl p-5 hover:border-gray-700 transition-colors">
                {/* 카드 상단 정보 */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="text-center min-w-[50px]">
                      <span className="text-3xl font-black text-gray-200">{order.orderNumber}</span>
                      <p className="text-xs text-gray-500">번</p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                            order.status === '조리중'
                              ? 'bg-blue-600/30 text-blue-400 border border-blue-500/30'
                              : order.status === '대기중'
                              ? 'bg-purple-600/30 text-purple-400 border border-purple-500/30'
                              : 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          ● {order.status}
                        </span>
                        {order.kakaoSent && (
                          <span className="text-xs text-gray-400 border border-gray-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <MessageSquare className="w-3 h-3 text-amber-400" /> 카카오 알림
                          </span>
                        )}
                      </div>

                      {/* 메뉴 목록 */}
                      <div className="flex flex-wrap gap-2">
                        {order.items.map((item, idx) => (
                          <span
                            key={idx}
                            className="bg-[#242731] text-xs px-3 py-1.5 rounded-lg text-gray-200 flex items-center gap-1.5 border border-gray-800"
                          >
                            {item.icon} {item.name} <span className="text-amber-400 font-bold">×{item.count}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="text-right text-xs text-gray-400 space-y-1">
                    <p className="font-bold text-sm text-gray-200">{order.totalPrice.toLocaleString()}원</p>
                    <p>{order.time}</p>
                    <p className="text-gray-500">{order.phone}</p>
                  </div>
                </div>

                {/* 카드 하단 액션 버튼 */}
                <div className="flex gap-2 pt-3 border-t border-gray-800/60">
                  {order.status === '대기중' && (
                    <button
                      onClick={() => handleStatusChange(order.id, '조리중')}
                      className="flex-1 py-3 bg-[#242731] hover:bg-[#2e323f] text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                    >
                      조리 시작
                    </button>
                  )}
                  {order.status === '조리중' && (
                    <button
                      onClick={() => handleStatusChange(order.id, '수령가능')}
                      className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-sm font-semibold rounded-xl transition-colors cursor-pointer text-white"
                    >
                      완성 처리 (알림톡 발송)
                    </button>
                  )}
                  {order.status === '수령가능' && (
                    <button 
                      onClick={() => handleStatusChange(order.id, '수령완료')}
                      className="flex-1 py-3 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-400 text-sm font-semibold rounded-xl border border-emerald-800/60 transition-colors cursor-pointer"
                    >
                      수령 완료 처리
                    </button>
                  )}
                  
                  <button 
                    onClick={() => handleCancel(order.id)}
                    className="px-5 py-3 bg-[#242731] hover:bg-red-950/40 hover:text-red-400 text-xs text-gray-400 font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    취소
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* 매출 통계 탭 예시 */
        <div className="bg-[#1a1c23] p-8 rounded-2xl border border-gray-800 text-center space-y-3">
          <p className="text-gray-400 text-sm">현재까지 누적 실시간 매출</p>
          <p className="text-4xl font-extrabold text-emerald-400">{totalRevenue.toLocaleString()}원</p>
          <p className="text-xs text-gray-500">총 {totalOrderCount}건의 결제 완료 내역 기준</p>
        </div>
      )}
    </div>
  );
}