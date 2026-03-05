const mongoose = require('mongoose');
require('dotenv').config({ override: true }); // 解决你之前的dotenv提示

// 连接数据库函数
const connectDB = async () => {
  try {
    // 从.env读取连接字符串（本地/云端通用）
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ziantong_db';
    
    // 建立连接（添加稳定连接配置）
    const conn = await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`✅ MongoDB连接成功！地址：${conn.connection.host}:${conn.connection.port}`);
    console.log(`🔗 当前数据库：${conn.connection.name}`);
  } catch (error) {
    console.error(`❌ MongoDB连接失败：${error.message}`);
    process.exit(1); // 连接失败时退出进程，避免僵尸服务
  }
};

module.exports = connectDB;