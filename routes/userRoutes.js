// routes/userRoutes.js
import express from 'express';
import { registerUser } from '../controllers/auth/registerHandler.js';
import { loginUser } from '../controllers/auth/loginHandler.js';
import { firebaseAuth } from '../controllers/auth/firebaseHandler.js';
import { sendPasswordReset, verifyReset, resetPassword } from '../controllers/password/passwordResetHandler.js';
import { testSmtp } from '../controllers/utils/email.js';
import { changePasswordAuthenticated, getProfile, updateProfile } from '../controllers/profile/profileHandler.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
// password reset endpoints
router.post('/forgot-password', sendPasswordReset);
router.post('/verify-reset', verifyReset);
router.post('/reset-password', resetPassword);
// dev helper to test SMTP config
router.get('/test-smtp', testSmtp);

// Firebase ID token based auth (client obtains idToken from Firebase JS SDK)
router.post('/firebase-auth', firebaseAuth);
router.post('/change-password', changePasswordAuthenticated);

// profile endpoints (require local JWT)
router.get('/me', getProfile);
router.put('/me', updateProfile);

export default router;
