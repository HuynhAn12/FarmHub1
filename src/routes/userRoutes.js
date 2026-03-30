// routes/userRoutes.js
import express from 'express';
import { changePasswordAuthenticated, getProfile, updateProfile } from '../controllers/userController.js';
import { registerUser, loginUser, sendPasswordReset, verifyReset, resetPassword } from '../controllers/authController.js';
import { firebaseAuth } from '../controllers/authController.js';
const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
// password reset endpoints
router.post('/forgot-password', sendPasswordReset);
router.post('/verify-reset', verifyReset);
router.post('/reset-password', resetPassword);
// dev helper to test SMTP config
//router.get('/test-smtp', testSmtp);

// Firebase ID token based auth (client obtains idToken from Firebase JS SDK)
router.post('/firebase-auth', firebaseAuth);
router.post('/change-password', changePasswordAuthenticated);

// profile endpoints (require local JWT)
router.get('/me', getProfile);
router.put('/me', updateProfile);

export default router;
