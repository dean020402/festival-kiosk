import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import {GetClient} from '../config/db';
export const verifyPin = async (req:Request, res:Response) => {
    try{
        const {pin} =req.body();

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
    try {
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
        console.error('주문 목록 조회 에러:',error);
        return res .status(500).json({
            success: false,
            message:'주문 목록을 가져오는 데 실패했습니다',
        });
    }finally{
        client.release();
    }

};