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

        // 3. 결제 정보 저장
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

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "결제가 완료 되었습니다",
            data: {
                orderId: order_id,
                amount: amount,
                status: "completed"
            }
        });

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

export default router;
