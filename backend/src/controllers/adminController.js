const { AppError, asyncHandler } = require('../middleware/errorHandler');
const categoryModel = require('../models/categoryModel');
const foodModel = require('../models/foodModel');
const couponModel = require('../models/couponModel');
const orderModel = require('../models/orderModel');
const userModel = require('../models/userModel');
const reviewModel = require('../models/reviewModel');
const { slugify } = require('../services/authService');
const { ORDER_STATUSES } = require('../services/orderService');

// Dashboard Stats
const getDashboard = asyncHandler(async (_req, res) => {
  const stats = await orderModel.getDashboardStats();
  res.json({ success: true, data: stats });
});

// --- FOOD ITEMS ---
const listFoods = asyncHandler(async (req, res) => {
  const items = await foodModel.list({
    search: req.query.search || '',
    category: req.query.category || '',
    sort: req.query.sort || 'newest',
    includeUnavailable: true,
    limit: 200,
  });
  res.json({ success: true, data: items });
});

const createFood = asyncHandler(async (req, res) => {
  const slugBase = slugify(req.body.slug || req.body.name);
  const uniqueSlug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
  const created = await foodModel.create({
    categoryId: Number(req.body.categoryId),
    name: req.body.name,
    slug: uniqueSlug,
    description: req.body.description,
    price: Number(req.body.price),
    originalPrice: req.body.originalPrice ? Number(req.body.originalPrice) : null,
    imageUrl: req.body.imageUrl,
    isVeg: Boolean(req.body.isVeg),
    isPopular: Boolean(req.body.isPopular),
    isBestseller: Boolean(req.body.isBestseller),
    isAvailable: req.body.isAvailable !== false,
    prepTimeMins: Number(req.body.prepTimeMins) || 20,
    calories: req.body.calories ? Number(req.body.calories) : null,
    servingSize: req.body.servingSize || '1 Serving',
    spiceLevel: req.body.spiceLevel || 'Medium',
  });
  res.status(201).json({ success: true, message: 'Food item added.', data: created });
});

const updateFood = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await foodModel.findById(id);
  if (!existing) throw new AppError('Food item not found.', 404);

  const updated = await foodModel.update(id, {
    categoryId: Number(req.body.categoryId ?? existing.category_id),
    name: req.body.name ?? existing.name,
    slug: req.body.slug ? slugify(req.body.slug) : existing.slug,
    description: req.body.description ?? existing.description,
    price: Number(req.body.price ?? existing.price),
    originalPrice:
      req.body.originalPrice !== undefined && req.body.originalPrice !== ''
        ? Number(req.body.originalPrice)
        : req.body.originalPrice === ''
          ? null
          : existing.original_price,
    imageUrl: req.body.imageUrl ?? existing.image_url,
    isVeg: req.body.isVeg !== undefined ? Boolean(req.body.isVeg) : Boolean(existing.is_veg),
    isPopular:
      req.body.isPopular !== undefined ? Boolean(req.body.isPopular) : Boolean(existing.is_popular),
    isBestseller:
      req.body.isBestseller !== undefined
        ? Boolean(req.body.isBestseller)
        : Boolean(existing.is_bestseller),
    isAvailable:
      req.body.isAvailable !== undefined
        ? Boolean(req.body.isAvailable)
        : Boolean(existing.is_available),
    prepTimeMins: Number(req.body.prepTimeMins ?? existing.prep_time_mins),
    calories:
      req.body.calories !== undefined && req.body.calories !== ''
        ? Number(req.body.calories)
        : existing.calories,
    servingSize: req.body.servingSize ?? existing.serving_size,
    spiceLevel: req.body.spiceLevel ?? existing.spice_level,
  });
  res.json({ success: true, message: 'Food item updated.', data: updated });
});

const deleteFood = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await foodModel.findById(id);
  if (!existing) throw new AppError('Food item not found.', 404);
  await foodModel.remove(id);
  res.json({ success: true, message: 'Food item deleted.' });
});

// --- CATEGORIES ---
const listCategories = asyncHandler(async (_req, res) => {
  const categories = await categoryModel.listAll();
  res.json({ success: true, data: categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.slug || req.body.name);
  const created = await categoryModel.create({
    name: req.body.name,
    slug,
    description: req.body.description,
    imageUrl: req.body.imageUrl,
    displayOrder: req.body.displayOrder,
    isActive: req.body.isActive !== false,
  });
  res.status(201).json({ success: true, message: 'Category created.', data: created });
});

const updateCategory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await categoryModel.findById(id);
  if (!existing) throw new AppError('Category not found.', 404);
  const updated = await categoryModel.update(id, {
    name: req.body.name ?? existing.name,
    slug: req.body.slug ? slugify(req.body.slug) : existing.slug,
    description: req.body.description ?? existing.description,
    imageUrl: req.body.imageUrl ?? existing.image_url,
    displayOrder: req.body.displayOrder ?? existing.display_order,
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : Boolean(existing.is_active),
  });
  res.json({ success: true, message: 'Category updated.', data: updated });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await categoryModel.findById(id);
  if (!existing) throw new AppError('Category not found.', 404);
  await categoryModel.remove(id);
  res.json({ success: true, message: 'Category deleted.' });
});

// --- ORDERS ---
const listOrders = asyncHandler(async (req, res) => {
  const orders = await orderModel.listAll({
    status: req.query.status || 'All',
    search: req.query.search || '',
    limit: req.query.limit || 100,
    offset: req.query.offset || 0,
  });
  res.json({ success: true, data: orders });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { status, reason } = req.body;
  if (!ORDER_STATUSES.includes(status)) {
    throw new AppError(`Invalid order status. Allowed: ${ORDER_STATUSES.join(', ')}`, 400);
  }
  const existing = await orderModel.findById(id);
  if (!existing) throw new AppError('Order not found.', 404);

  const updated = await orderModel.updateStatus(id, status, reason);
  res.json({
    success: true,
    message: `Order ${updated.order_number} marked as ${status}.`,
    data: updated,
  });
});

// --- COUPONS ---
const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await couponModel.listAll();
  res.json({ success: true, data: coupons });
});

const createCoupon = asyncHandler(async (req, res) => {
  const created = await couponModel.create(req.body);
  res.status(201).json({ success: true, message: 'Coupon created.', data: created });
});

const updateCoupon = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await couponModel.findById(id);
  if (!existing) throw new AppError('Coupon not found.', 404);
  const updated = await couponModel.update(id, {
    code: req.body.code ?? existing.code,
    title: req.body.title ?? existing.title,
    description: req.body.description ?? existing.description,
    discountType: req.body.discountType ?? existing.discount_type,
    discountValue: req.body.discountValue ?? existing.discount_value,
    minOrderAmount: req.body.minOrderAmount ?? existing.min_order_amount,
    maxDiscountAmount:
      req.body.maxDiscountAmount !== undefined
        ? req.body.maxDiscountAmount
        : existing.max_discount_amount,
    usageLimit: req.body.usageLimit !== undefined ? req.body.usageLimit : existing.usage_limit,
    expiresAt: req.body.expiresAt !== undefined ? req.body.expiresAt : existing.expires_at,
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : Boolean(existing.is_active),
  });
  res.json({ success: true, message: 'Coupon updated.', data: updated });
});

const deleteCoupon = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await couponModel.findById(id);
  if (!existing) throw new AppError('Coupon not found.', 404);
  await couponModel.remove(id);
  res.json({ success: true, message: 'Coupon deleted.' });
});

// --- USERS ---
const listUsers = asyncHandler(async (req, res) => {
  const users = await userModel.listAll({ search: req.query.search || '' });
  res.json({ success: true, data: users });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await userModel.findByIdSafe(id);
  if (!existing) throw new AppError('User not found.', 404);
  const updated = await userModel.setActiveStatus(id, req.body.isActive);
  res.json({
    success: true,
    message: `User ${updated.is_active ? 'activated' : 'deactivated'}.`,
    data: updated,
  });
});

// --- REVIEWS ---
const listReviews = asyncHandler(async (_req, res) => {
  const reviews = await reviewModel.listAll();
  res.json({ success: true, data: reviews });
});

const updateReview = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const updated = await reviewModel.updateModeration(id, {
    isApproved: req.body.isApproved,
    isFeatured: req.body.isFeatured,
  });
  if (!updated) throw new AppError('Review not found.', 404);
  res.json({ success: true, message: 'Review updated.', data: updated });
});

const deleteReview = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await reviewModel.remove(id);
  res.json({ success: true, message: 'Review deleted.' });
});

module.exports = {
  getDashboard,
  listFoods,
  createFood,
  updateFood,
  deleteFood,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listOrders,
  updateOrderStatus,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  listUsers,
  toggleUserStatus,
  listReviews,
  updateReview,
  deleteReview,
};
