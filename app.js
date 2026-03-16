const express = require('express');
const multer = require('multer');
const path = require('path');
const productController = require('./controllers/productController');

const app = express();
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Cấu hình Multer [cite: 6]
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (allowedMimes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Định dạng ảnh không hợp lệ'));
        }
    }
});

// Định nghĩa Routes
app.get('/', productController.getAllProducts);
app.get('/add', (req, res) => res.render('add', { errors: undefined }));
app.post('/add', upload.single('image'), productController.addProduct);
app.get('/detail/:id', productController.getProductDetail);
app.get('/edit/:id', productController.getEditForm);
app.post('/edit', upload.single('image'), productController.updateProduct);
app.get('/delete/:id', productController.deleteProduct);

// Xử lý lỗi Multer
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.render('add', { errors: ['Kích thước ảnh không được vượt quá 5MB'] });
        }
    } else if (err.message === 'Định dạng ảnh không hợp lệ') {
        return res.render('add', { errors: ['Định dạng ảnh không hợp lệ (JPG, PNG, GIF, WebP)'] });
    }
    next(err);
});

app.listen(3000, () => console.log('Server running at http://localhost:3000'));