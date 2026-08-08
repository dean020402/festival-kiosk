import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import {GetClient} from '../config/db';

const VALID_ORDER_STATUSES = ['대기중','조리중','수령가능','수령완료','취소됨'];

export const verifyPin = async (req:Request, res:Response) => {
    try{
        const {pin} =req.body;

        if (!pin){
            return res.status(400).json({
                success: false,
                message: 'PIN 번호를 입력해주세요.',
            });
        }

        const CORRECT_PIN =process.env.ADMIN_PIN || '3457';

        if (pin===CORRECT_PIN) {
            const token =jwt.sign(
                {role:'admin'},
                process.env.JWT_SECRET || 'secret',
                { expiresIn :'2h'}
            );
            return res.status(200).json({
                success: true,
                message:'인증에 성공했습니다',
                token: token,
            });
        } else{
            return res.status(401).json({
                success: false,
                messange: '비밀번호가 올바르지 않습니다.'
            });
        }
    } catch (error) {
        console.error('PIN verify error:',error);
        return res.status(500).json({
            success: false,
            message: '서버 내부 오류가 발생했습니다.',
        });
    }
};

export const getAdminOrders = async (req: Request, res: Response) => {
    const client = await GetClient();
    try{
        const query = `
        SELECT
          o.order_id,
            o.phone_number,
            o.total_amount,
            o.order_status,
            o.created_at,
            p.method AS payment_method,
            json_agg(
                json_build_object(
                    'menu_id', om.menu_id,
                    'quantity', om.quantity,
                    'name', m.name,
                    'image_url', m.image_url
                )
            ) AS items
            FROM orders o
            LEFT JOIN payment p ON o.order_id = p.order_id
            LEFT JOIN ordermenu om ON o.order_id = om.order_id
            LEFT JOIN menu m ON om.menu_id = m.menu_id
            GROUP BY o.order_id, p.method
            ORDER BY o.created_at DESC;`;
        const result = await client.query(query);

        return res.status(200).json({
            success: true,
            orders: result.rows,
                });
    } catch (error){
        console.error('주문 목록 조회 오류:', error);
        return res.status(500).json({
            success: false,
            message:'주문 목록을 가져오는데 실패했습니다',
        });
    }finally{
        client.release();
    }
};

export const updateOrderStatus = async (req : Request, res: Response)=>{
    const {orderId}= req.params;
    const {status}= req.body;

    if (!status || !VALID_ORDER_STATUSES.includes(status)){
        return res.status(400).json({
            success: false,
            message: `유효하지 않은 상태값입니다. (허용값: ${VALID_ORDER_STATUSES.join(',')})`
        });
    }
    const client = await GetClient();
    try{
        const result = await client.query(
            `UPDATE orders SET order_status =$1 WHERE order_id =$2 RETURNING order_id, order_status`,
            [status,orderId]
        );

        if (result.rowCount ===0){
            return res.status(404).json({
                success: false,
                message: '해당 주문을 찾을 수 없습니다',
            });
        }
        return res.status(200).json({
            success: true,
            message: '주문 상태가 변경되었습니다.',
        });
    } finally{
        client.release();
    }
};

export const cancelOrder = async (req: Request, res:Response) => {
    const {orderId} =req.params;
    const { cancelReason }= req.body;

    const client = await GetClient();
    try{
        const orderResult = await client.query(
             `SELECT o.order_status, p.payment_key, p.method
             FROM orders o
             LEFT JOIN payment p ON o.order_id = p.order_id
             WHERE o.order_id = $1`,
            [orderId]

        );

        if (orderResult.rowCount ===0){
            return res.status(404).json({
                success:false,
                message:'해당 주문을 찾을 수 없습니다.',
            });
        }
        const {order_status, payment_key, method} = orderResult.rows[0];

        if (order_status === '취소됨') {
            return res.status(200).json({
                success: true,
                message:'이미 취소된 주문입니다.',
            });
        }
          const isOnlinePayment = method && method !== '계좌이체' && payment_key;

        if (isOnlinePayment) {
            const TOSS_SECRET_KEY = process.env.TOSS_SECRET_KEY;

            if (!TOSS_SECRET_KEY) {
                console.error('TOSS_SECRET_KEY 환경변수가 설정되어 있지 않습니다.');
                return res.status(500).json({
                    success: false,
                    message: 'PG 결제취소 설정(TOSS_SECRET_KEY)이 되어있지 않아 결제를 취소할 수 없습니다.',
                });
            }

            try {
                const basicAuth = Buffer.from(`${TOSS_SECRET_KEY}:`).toString('base64');
                await axios.post(
                    `https://api.tosspayments.com/v1/payments/${payment_key}/cancel`,
                    { cancelReason: cancelReason || '관리자에 의한 주문 취소' },
                    {
                        headers: {
                            Authorization: `Basic ${basicAuth}`,
                            'Content-Type': 'application/json',
                        },
                    }
                );
            } catch (pgError: any) {
                const pgMessage =
                    pgError?.response?.data?.message || pgError.message || '알 수 없는 PG 오류';
                console.error('🔴 토스페이먼츠 결제취소 실패:', pgMessage);
                return res.status(502).json({
                    success: false,
                    message: `결제 취소에 실패했습니다 (PG 응답: ${pgMessage}). 주문 상태는 변경되지 않았습니다.`,
                });
            }
        }

        // 3. 결제 취소(또는 결제 없음)가 확인된 경우에만 주문 상태를 '취소됨'으로 변경
        await client.query(
            `UPDATE orders SET order_status = '취소됨' WHERE order_id = $1`,
            [orderId]
        );

        return res.status(200).json({
            success: true,
            message: isOnlinePayment
                ? '결제가 취소되고 주문이 취소되었습니다.'
                : '주문이 취소되었습니다.',
        });
    } catch (error) {
        console.error('주문 취소 에러:', error);
        return res.status(500).json({
            success: false,
            message: '주문 취소 중 오류가 발생했습니다.',
        });
    } finally {
        client.release();
    }
};
