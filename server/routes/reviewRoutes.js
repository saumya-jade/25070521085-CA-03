const express = require("express");
const { protect } = require("../middleware/auth");
const r = require("../controllers/reviewController");

const router = express.Router();

router.get("/:productId", r.listReviews);
router.get("/:productId/can-review", protect, r.canReview);
router.post("/:productId", protect, r.addReview);

module.exports = router;