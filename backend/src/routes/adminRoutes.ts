import {Router} from 'express';
import {verifyPin,getAdminOrders} from '../controllers/adminController';

const router =Router();

router.post('/verify-pin', verifyPin);

router.get('/orders', getAdminOrders);

export default router;