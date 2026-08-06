import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import paymentRouter from "./routes/order";
import adminRouter from "./routes/adminRoutes";

dotenv.config();

const app = express();
// 프론트엔드의 API_BASE('http://localhost:5000')에 맞춰 포트를 5000으로 지정합니다.
const PORT = process.env.PORT || 5000;

// ==========================================
// 1. 필수 미들웨어 설정
// ==========================================

app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost:5174', 'http://172.30.1.78:5174'],
    credentials: true
}));

app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));


// ==========================================
// 2. 라우터 등록
// ==========================================

// 주문 및 결제 승인 API: POST http://localhost:5000/api/order
app.use("/api/order", paymentRouter); 

// 관리자 전용 API: GET http://localhost:5000/api/admin/orders 등
app.use("/api/admin", adminRouter);

// 헬스체크용 엔드포인트
app.get("/", (req, res) => {
    res.send("Festival Kiosk Backend Server is Running!");
});


// ==========================================
// 3. 서버 실행
// ==========================================
app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`  🚀 서버가 성공적으로 시작되었습니다!`);
    console.log(`  📡 주소: http://localhost:${PORT}`);
    console.log(`  주문 API: http://localhost:${PORT}/api/order`);
    console.log(`==================================================`);
});