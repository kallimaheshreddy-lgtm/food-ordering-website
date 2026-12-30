const { AppError, asyncHandler } = require('../middleware/errorHandler');
const addressModel = require('../models/addressModel');

const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await addressModel.listByUser(req.user.id);
  res.json({ success: true, data: addresses });
});

const createAddress = asyncHandler(async (req, res) => {
  const existing = await addressModel.listByUser(req.user.id);
  const shouldBeDefault = req.body.isDefault || existing.length === 0;
  const address = await addressModel.create(req.user.id, {
    ...req.body,
    isDefault: shouldBeDefault,
  });
  res.status(201).json({
    success: true,
    message: 'Delivery address saved.',
    data: address,
  });
});

const updateAddress = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await addressModel.findByIdForUser(id, req.user.id);
  if (!existing) {
    throw new AppError('Address not found.', 404);
  }
  const updated = await addressModel.update(id, req.user.id, req.body);
  res.json({ success: true, message: 'Address updated.', data: updated });
});

const deleteAddress = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await addressModel.findByIdForUser(id, req.user.id);
  if (!existing) {
    throw new AppError('Address not found.', 404);
  }
  await addressModel.remove(id, req.user.id);
  res.json({ success: true, message: 'Address removed.' });
});

const makeDefaultAddress = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await addressModel.findByIdForUser(id, req.user.id);
  if (!existing) {
    throw new AppError('Address not found.', 404);
  }
  const updated = await addressModel.setDefault(id, req.user.id);
  res.json({ success: true, message: 'Default address updated.', data: updated });
});

module.exports = {
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  makeDefaultAddress,
};
