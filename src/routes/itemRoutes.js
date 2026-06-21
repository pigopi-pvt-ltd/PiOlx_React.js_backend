const express = require('express');
const multer = require('multer');
const path = require('path');
const { getItems, getItemById, createItem } = require('../controllers/itemController');
const auth = require('../middleware/auth');
const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + path.extname(file.originalname))
  }
});
const upload = multer({ storage: storage });

router.get('/', auth, getItems);
router.get('/:id', auth, getItemById);
router.post('/', auth, upload.array('images', 4), createItem);

module.exports = router;
