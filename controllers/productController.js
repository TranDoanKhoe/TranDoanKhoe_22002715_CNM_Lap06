const { docClient, TABLE_NAME } = require('../models/productModel');
const { ScanCommand, GetCommand, PutCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const fs = require('fs');
const path = require('path');

// 1. Hiển thị danh sách sản phẩm + Xử lý tìm kiếm
exports.getAllProducts = async(req, res) => {
    try {
        const { search } = req.query;
        const data = await docClient.send(new ScanCommand({ TableName: TABLE_NAME }));
        let products = data.Items || [];

        if (search) {
            products = products.filter(p =>
                p.name.toLowerCase().includes(search.toLowerCase())
            );
        }

        res.render('index', {
            products,
            message: req.query.msg,
            searchTerm: search || ""
        });
    } catch (err) {
        res.status(500).send("Lỗi hệ thống: " + err.message);
    }
};

// 2. Thêm sản phẩm mới
exports.addProduct = async(req, res) => {
    try {
        const { name, price, unit_in_stock } = req.body;

        // Validation - Kiểm tra dữ liệu nhập
        let errors = [];

        if (!name || name.trim() === "") {
            errors.push("Tên sản phẩm không được để trống");
        } else if (name.trim().length < 3) {
            errors.push("Tên sản phẩm phải có ít nhất 3 ký tự");
        } else if (name.trim().length > 100) {
            errors.push("Tên sản phẩm không được vượt quá 100 ký tự");
        }

        if (!price || isNaN(price) || Number(price) <= 0) {
            errors.push("Giá bán phải là số dương");
        }

        if (!unit_in_stock || isNaN(unit_in_stock) || Number(unit_in_stock) < 0) {
            errors.push("Số lượng phải là số không âm");
        }

        if (!req.file) {
            errors.push("Vui lòng chọn ảnh sản phẩm");
        } else {
            const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!allowedMimes.includes(req.file.mimetype)) {
                errors.push("Định dạng ảnh không hợp lệ (JPG, PNG, GIF, WebP)");
            }
        }

        // Nếu có lỗi, trả về trang add với thông báo lỗi
        if (errors.length > 0) {
            return res.render('add', { errors });
        }

        const newItem = {
            id: Date.now().toString(),
            name: name.trim(),
            price: Number(price),
            unit_in_stock: Number(unit_in_stock),
            url_image: `/uploads/${req.file.filename}`
        };
        await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: newItem }));
        res.redirect('/?msg=Thêm sản phẩm thành công!');
    } catch (err) {
        res.render('add', { errors: ["Lỗi hệ thống: " + err.message] });
    }
};

// 3. Xem chi tiết sản phẩm
exports.getProductDetail = async(req, res) => {
    const data = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { id: req.params.id } }));
    res.render('detail', { product: data.Item });
};

// 4. Lấy form sửa sản phẩm
exports.getEditForm = async(req, res) => {
    const data = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { id: req.params.id } }));
    res.render('edit', { product: data.Item, errors: undefined });
};

// 5. Cập nhật sản phẩm
exports.updateProduct = async(req, res) => {
    try {
        const { id, name, price, unit_in_stock, old_image } = req.body;

        // Validation - Kiểm tra dữ liệu nhập
        let errors = [];

        if (!name || name.trim() === "") {
            errors.push("Tên sản phẩm không được để trống");
        } else if (name.trim().length < 3) {
            errors.push("Tên sản phẩm phải có ít nhất 3 ký tự");
        } else if (name.trim().length > 100) {
            errors.push("Tên sản phẩm không được vượt quá 100 ký tự");
        }

        if (!price || isNaN(price) || Number(price) <= 0) {
            errors.push("Giá bán phải là số dương");
        }

        if (!unit_in_stock || isNaN(unit_in_stock) || Number(unit_in_stock) < 0) {
            errors.push("Số lượng phải là số không âm");
        }

        if (req.file) {
            const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!allowedMimes.includes(req.file.mimetype)) {
                errors.push("Định dạng ảnh không hợp lệ (JPG, PNG, GIF, WebP)");
            }
        }

        // Nếu có lỗi, trả về trang edit với thông báo lỗi
        if (errors.length > 0) {
            const product = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { id } }));
            return res.render('edit', { product: product.Item, errors });
        }

        let url_image = old_image;

        // Xử lý xóa ảnh cũ nếu upload ảnh mới
        if (req.file) {
            url_image = `/uploads/${req.file.filename}`;
            if (old_image) {
                const oldPath = path.join(__dirname, '../public', old_image);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
        }

        const params = {
            TableName: TABLE_NAME,
            Item: {
                id,
                name: name.trim(),
                price: Number(price),
                unit_in_stock: Number(unit_in_stock),
                url_image
            }
        };
        await docClient.send(new PutCommand(params));
        res.redirect('/?msg=Cập nhật sản phẩm thành công!');
    } catch (err) {
        res.redirect('/?msg=Lỗi khi cập nhật: ' + err.message);
    }
};

// 6. Xóa sản phẩm
exports.deleteProduct = async(req, res) => {
    try {
        const item = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { id: req.params.id } }));
        if (item.Item && item.Item.url_image) {
            const imgPath = path.join(__dirname, '../public', item.Item.url_image);
            if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
        }
        await docClient.send(new DeleteCommand({ TableName: TABLE_NAME, Key: { id: req.params.id } }));
        res.redirect('/?msg=Xóa thành công!');
    } catch (err) {
        res.redirect('/?msg=Lỗi khi xóa');
    }
};