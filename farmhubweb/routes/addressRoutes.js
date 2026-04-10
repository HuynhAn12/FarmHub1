import express from 'express';
const router = express.Router();
import * as addrController from '../controllers/addressController.js';

router.get('/me', addrController.getAddresses);
router.get('/:id', addrController.getAddressById);
router.post('/', addrController.addAddress);
router.put('/:id', addrController.updateAddress);
router.delete('/:id', addrController.deleteAddress);

export default router;