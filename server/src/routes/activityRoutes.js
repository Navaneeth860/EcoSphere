import { Router } from 'express';
import { 
  getActivities, 
  createActivity, 
  updateActivity, 
  deleteActivity 
} from '../controllers/activityController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validator.js';
import { activitySchema } from '../validators/index.js';

const router = Router();

// All activity routes require user authentication
router.use(requireAuth);

router.get('/', getActivities);
router.post('/', validate(activitySchema), createActivity);
router.put('/:id', updateActivity);
router.delete('/:id', deleteActivity);

export default router;

