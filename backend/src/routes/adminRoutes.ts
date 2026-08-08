import {Router} from 'express';
import {cancelOrder, getAdminOrders, updateOrderStatus, verifyPin} from '../controllers/adminController';
const router =Router();

router.post('/verify-pin', verifyPin);

router.get('/orders', getAdminOrders);

router.patch('/orders/:orderId/status', updateOrderStatus);

router.patch('/orders/:orderId/cancel',cancelOrder);



export default router;