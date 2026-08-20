import { Router } from 'express';
import { getAIDecision } from '../services/aiService.js';
import { validateItemInput } from '../utils/validator.js';
import { authenticateUser } from '../middleware/auth.js';
import Item from '../models/Item.js';
import Activity from '../models/Activity.js';

const router = Router();

router.post('/recommend', authenticateUser, async (req, res) => {
  const validation = validateItemInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({ success: false, message: validation.error });
  }

  try {
    const result = await getAIDecision(validation.data);
    if (!result.success) {
      return res.status(502).json({ success: false, message: 'Reloop Intelligence is temporarily unavailable. Please try again.' });
    }

    // Save the item and the recommendation to the database
    const item = await Item.create({
      ownerId: req.user.id,
      description: validation.data.description,
      category: validation.data.category,
      condition: validation.data.condition,
      age: validation.data.age,
      aiRecommendation: result.data.decision,
      aiReason: result.data.reason,
      aiConfidence: result.data.confidence,
      aiModel: result.data.model,
      aiProvider: result.data.provider,
      aiSource: result.data.source,
      selectedAction: 'NONE'
    });

    // Save history activity
    await Activity.create({
      userId: req.user.id,
      type: 'AI_RECOMMENDATION',
      description: `Analyzed item "${item.description}": recommended ${item.aiRecommendation}`,
      itemId: item._id,
      details: {
        decision: item.aiRecommendation,
        reason: item.aiReason,
        confidence: item.aiConfidence,
        source: item.aiSource
      }
    });

    res.json({
      success: true,
      message: 'AI recommendation complete',
      data: {
        itemId: item._id,
        decision: item.aiRecommendation,
        reason: item.aiReason,
        confidence: item.aiConfidence,
        source: item.aiSource
      }
    });
  } catch (err) {
    console.error('AI Recommend Route Error:', err);
    res.status(500).json({ success: false, message: 'Server error during AI recommendation' });
  }
});

export default router;
