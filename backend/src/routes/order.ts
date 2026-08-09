import {Router} from "express";
import axios from "axios";
import { GetClient } from "../config/db.ts";

const router = Router();
//여기 까지가 라이브러리 및 모듈 로드
router.post("/",async(req,res)=>{ // /confirm 을 통해 들어오는 post 요청을 처리를 한다
   const { 
        order_id, 
        amount,
        orderName,
        items,
        paymentMethod
    } = req.body;

    // 필수 필드 검증
    if (!order_id || !amount) {
      return res.status(400).json({
        success: false,
        message: "주문 ID와 금액은 필수입니다."
      });
    }

    const client = await GetClient();

    let transactionStart = false;
    try {
        // 1. 주문 정보 저장 (paymentKey 없이도 동작하도록 수정)
        await client.query("BEGIN");
        transactionStart = true;

          const paymentSql = `
            INSERT INTO payment (payment_key, order_id, method, amount, approved_at)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (payment_key) DO NOTHING;
         `;
         await client.query(paymentSql, [
            order_id,
            order_id,
            paymentMethod || '토스페이',
            amount,
            new Date().toISOString()
         ]);

        const orderSql = `
            INSERT INTO orders (order_id, phone_number, total_amount, order_type, order_status, payment_key)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (order_id) DO NOTHING;
        `;
        await client.query(orderSql, [order_id, '010-0000-0000', amount, '부스', '결제가 완료 되었습니다', order_id]);

        // 2. 주문 메뉴 정보 저장
        if (Array.isArray(items) && items.length > 0) {
            for (const item of items) {
                const detailSql = `
                    INSERT INTO ordermenu (order_id, menu_id, quantity)
                    VALUES ($1, $2, $3)
                `;
                await client.query(detailSql, [order_id, item.id || 0, item.quantity || 1]);
            }
        }
        await client.query("COMMIT");
        return res.json({ success: true, message: "결제가 완료 되었습니다", data: { orderId: order_id, amount, status: "completed" } });
    } catch(error: any) {
        if (transactionStart){
            await client.query("ROLLBACK");
        }
        console.error("🔴 [에러 발생 원인]:", error.message);

        return res.status(500).json({
            success: false,
            message:"결제 또는 주문 처리중 오류가 발생했습니다.",
            error: error.message
        });
    } finally{
        client.release();
    }
});

router.post("/confirm", async (req,res)=>{
    const {paymentKey, orderId, amount, items} = req.body;

    if (!paymentKey || !orderId || !amount){
        return res.status(400).json({
            success: false,
            message: "paymentKey,orderId,amount는 필수입니다."
        });
    }
    const TOSS_SECRET_KEY = process.env.TOSS_SECRET_KEY;
    if(!TOSS_SECRET_KEY){
        console.error("🔴 TOSS_SECRET_KEY 환경변수가 설정되어 있지 않습니다.")
        return res.status(500).json({
            success: false,
            message: "PG 결제승인 설정(TOSS_SECRET_KEY)이 되어있지 않아 결제를 승인할 수 없습니다."
        });
    }
    let tossData: any;
    try {
        const basicAuth = Buffer.from(`${TOSS_SECRET_KEY}:`).toString("base64");
        const tossRes = await axios.post(
            "https://api.tosspayments.com/v1/payments/confirm",
            { paymentKey, orderId, amount },
            {
                headers: {
                    Authorization: `Basic ${basicAuth}`,
                    "Content-Type": "application/json"
                }
            }
        );
        tossData = tossRes.data;
    } catch (pgError: any) {
        const pgMessage = pgError?.response?.data?.message || pgError.message || "알 수 없는 PG 오류";
        console.error("🔴 [토스 결제승인 실패]:", pgMessage);
        return res.status(502).json({
            success: false,
            message: `결제 승인에 실패했습니다 (PG 응답: ${pgMessage})`
        });
    }
      const client = await GetClient();
    let transactionStart = false;
    try {
        await client.query("BEGIN");
        transactionStart = true;

        const paymentSql = `
            INSERT INTO payment (payment_key, order_id, method, amount, approved_at)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (payment_key) DO NOTHING;
        `;
        await client.query(paymentSql, [
            paymentKey,
            orderId,
            tossData.method || "카드",
            tossData.totalAmount ?? amount,
            tossData.approvedAt || new Date().toISOString()
        ]);

        const orderSql = `
            INSERT INTO orders (order_id, phone_number, total_amount, order_type, order_status, payment_key)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (order_id) DO NOTHING;
        `;
        await client.query(orderSql, [
            orderId,
            "010-0000-0000",
            tossData.totalAmount ?? amount,
            "부스",
            "결제가 완료 되었습니다",
            paymentKey // 👈 order_id가 아니라 실제 토스 paymentKey를 저장
        ]);

        if (Array.isArray(items) && items.length > 0) {
            for (const item of items) {
                const detailSql = `
                    INSERT INTO ordermenu (order_id, menu_id, quantity)
                    VALUES ($1, $2, $3)
                `;
                await client.query(detailSql, [orderId, item.id || 0, item.quantity || 1]);
            }
        }
         await client.query("COMMIT");
        return res.json({
            success: true,
            message: "결제가 완료 되었습니다",
            data: { orderId, amount: tossData.totalAmount ?? amount, status: "completed" }
        });
    } catch (error: any) {
        if (transactionStart) {
            await client.query("ROLLBACK");
        }
        console.error("🔴 [주문 저장 실패 - 결제는 이미 승인됨]:", error.message);

        // ⚠️ 결제는 이미 토스에서 승인된 상태이므로, DB 저장이 실패하면
        // 돈만 빠져나가고 주문은 안 잡히는 최악의 상황이 됩니다. 반드시 자동 취소를 시도합니다.
        try {
            const basicAuth = Buffer.from(`${TOSS_SECRET_KEY}:`).toString("base64");
            await axios.post(
                `https://api.tosspayments.com/v1/payments/${paymentKey}/cancel`,
                { cancelReason: "주문 저장 실패로 인한 자동 취소" },
                { headers: { Authorization: `Basic ${basicAuth}`, "Content-Type": "application/json" } }
            );
        } catch (cancelError: any) {
            console.error("🔴 자동 결제취소도 실패:", cancelError?.response?.data?.message || cancelError.message);
        }

        return res.status(500).json({
            success: false,
            message: "결제는 완료되었지만 주문 저장에 실패해 결제를 자동 취소했습니다. 다시 시도해주세요.",
            error: error.message
        });
    } finally {
        client.release();
    }
});

export default router;
