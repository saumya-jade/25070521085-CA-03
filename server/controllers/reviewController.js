const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");

exports.listReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId }).sort({ createdAt: -1 });
    res.json({ success: true, reviews });
  } catch (err) {
    res.status(400).json({ success: false, message: "Could not load reviews." });
  }
};

// Kya is user ne ye product order kiya hai? (review form dikhane ke liye)
exports.canReview = async (req, res) => {
  try {
    const bought = await Order.exists({ user: req.user._id, "items.product": req.params.productId });
    const mine = await Review.findOne({ user: req.user._id, product: req.params.productId });
    res.json({ success: true, canReview: !!bought, myReview: mine || null });
  } catch (err) {
    res.status(400).json({ success: false, message: "Could not check review status." });
  }
};

exports.addReview = async (req, res) => {
  try {
    const productId = req.params.productId;
    const rating = parseInt(req.body.rating, 10);
    const comment = String(req.body.comment || "").trim();

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "Please choose a rating from 1 to 5." });
    }
    if (comment.length < 3 || comment.length > 500) {
      return res.status(400).json({ success: false, message: "Review must be 3 to 500 characters." });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });

    const bought = await Order.exists({ user: req.user._id, "items.product": productId });
    if (!bought) {
      return res.status(403).json({ success: false, message: "Only customers who ordered this product can review it." });
    }

    await Review.findOneAndUpdate(
      { user: req.user._id, product: productId },
      { user: req.user._id, product: productId, userName: req.user.name, rating, comment },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const stats = await Review.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: "$product", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    if (stats[0]) {
      await Product.updateOne(
        { _id: product._id },
        { $set: { rating: Math.round(stats[0].avg * 10) / 10, numReviews: stats[0].count } }
      );
    }

    const reviews = await Review.find({ product: productId }).sort({ createdAt: -1 });
    res.json({ success: true, message: "Thanks for your review!", reviews });
  } catch (err) {
    res.status(400).json({ success: false, message: "Could not save your review." });
  }
};