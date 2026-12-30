const { asyncHandler } = require('../middleware/errorHandler');
const categoryModel = require('../models/categoryModel');

const listCategories = asyncHandler(async (_req, res) => {
  const categories = await categoryModel.listPublic();
  res.json({ success: true, data: categories });
});

module.exports = { listCategories };
