const express = require('express');
const multer = require('multer');
const path = require('path');
const { getItems, getItemById, createItem, getItemContact } = require('../controllers/itemController');
const { z } = require('zod');
const validateSchema = require('../middleware/validate');
const auth = require('../middleware/auth');
const router = express.Router();

const { v2: cloudinary } = require('cloudinary');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  timeout: 60000
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'pi-olx-items',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
  }
});
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

const itemSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10).optional().or(z.literal('')),
  price: z.string().min(1).or(z.number()),
  category: z.string().min(1).optional()
});

router.get('/', getItems);
router.get('/:id', getItemById);
router.get('/:id/contact', auth, getItemContact);
router.post('/', auth, upload.array('images', 4), validateSchema(itemSchema), createItem);

module.exports = router;
