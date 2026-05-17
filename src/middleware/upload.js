// src/middleware/upload.js — Multer para upload de fotos
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../public/uploads/fotos'),
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, req.session.userId + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter(req, file, cb) {
    const allowed = ['.jpg', '.jpeg', '.png'];
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error('Apenas JPG/PNG são aceites.'));
    }
  },
});

module.exports = upload;
