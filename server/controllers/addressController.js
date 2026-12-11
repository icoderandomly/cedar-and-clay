import Address from '../models/Address.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ userId: req.user._id })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();
  res.status(200).json({ addresses });
});

export const createAddress = asyncHandler(async (req, res) => {
  const { label, fullName, phone, street, city, state, postalCode, country, isDefault } = req.body;

  if (!fullName || !phone || !street || !city || !state || !postalCode) {
    throw new AppError('All shipping address fields are required.', 400);
  }

  const existingCount = await Address.countDocuments({ userId: req.user._id });
  const shouldBeDefault = Boolean(isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ userId: req.user._id }, { isDefault: false });
  }

  const address = await Address.create({
    userId: req.user._id,
    label: label ? String(label).trim() : 'Home',
    fullName: String(fullName).trim(),
    phone: String(phone).trim(),
    street: String(street).trim(),
    city: String(city).trim(),
    state: String(state).trim(),
    postalCode: String(postalCode).trim(),
    country: country ? String(country).trim() : 'India',
    isDefault: shouldBeDefault
  });

  res.status(201).json({ address });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findById(req.params.id);
  if (!address) {
    throw new AppError('Address not found.', 404);
  }
  if (!address.userId.equals(req.user._id)) {
    throw new AppError('You do not have permission to edit this address.', 403);
  }

  const fields = ['label', 'fullName', 'phone', 'street', 'city', 'state', 'postalCode', 'country'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      const value = String(req.body[field]).trim();
      if (!value && field !== 'label') {
        throw new AppError(`${field} cannot be empty.`, 400);
      }
      address[field] = value || address[field];
    }
  }

  if (req.body.isDefault === true) {
    await Address.updateMany({ userId: req.user._id }, { isDefault: false });
    address.isDefault = true;
  }

  await address.save();
  res.status(200).json({ address });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findById(req.params.id);
  if (!address) {
    throw new AppError('Address not found.', 404);
  }
  if (!address.userId.equals(req.user._id)) {
    throw new AppError('You do not have permission to delete this address.', 403);
  }

  const wasDefault = address.isDefault;
  await address.deleteOne();

  if (wasDefault) {
    const nextAddress = await Address.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    if (nextAddress) {
      nextAddress.isDefault = true;
      await nextAddress.save();
    }
  }

  res.status(200).json({ message: 'Address removed.' });
});
