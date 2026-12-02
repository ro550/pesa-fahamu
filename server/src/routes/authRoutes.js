import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { signupSchema } from '../schemas/authSchemas.js';
import { signup } from '../controllers/authController.js';

const router = Router();

router.post('/signup', validate(signupSchema), signup);

export default router;