const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const connectDB = require('./config/db');

// 加载环境变量
dotenv.config();

// 连接数据库
connectDB();

// 初始化Express
const app = express();
const PORT = process.env.PORT || 3000;

// 中间件配置
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public'), { index: 'login.html' }));

// 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/user', require('./middleware/authMiddleware').protect, require('./routes/user')); // 需认证的路由
//app.use('/api/logs', require('./middleware/auth').protect, require('./routes/logs'));


// 测试接口
app.get('/api/test', (req, res) => {
  res.json({ message: '后端服务正常运行' });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});