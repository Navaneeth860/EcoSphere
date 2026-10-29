import { Router } from 'express';
import { saveOnboarding, getOnboarding } from '../controllers/onboardingController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validator.js';
import { onboardingSchema } from '../validators/index.js';

const router = Router();

// All onboarding routes require user authentication
router.use(requireAuth);

router.get('/', getOnboarding);
router.post('/', validate(onboardingSchema), saveOnboarding);

export default router;

