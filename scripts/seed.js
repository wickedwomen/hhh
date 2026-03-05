const mongoose = require('mongoose');
const User = require('../server/models/User');
const Asset = require('../server/models/Asset');
const connectDB = require('../server/config/db');
require('dotenv').config();

// 连接数据库
connectDB();

// 初始化默认数据
const seedData = async () => {
  try {
    // 1. 清空现有数据（测试环境用，生产环境注释）
    await User.deleteMany({});
    await Asset.deleteMany({});

    // 2. 创建默认管理员账户
    const adminUser = await User.create({
      username: 'admin',
      email: 'admin@ziantong.com',
      password: 'Admin@123', // 测试密码，生产环境需修改
      role: 'admin',
      twoFactorAuth: { enabled: false }
    });
    console.log(`✅ 管理员账户创建成功：${adminUser.email}`);

    // 3. 创建测试用户
    const testUser = await User.create({
      username: 'testuser',
      email: 'test@ziantong.com',
      password: 'Test@123',
      role: 'user'
    });
    console.log(`✅ 测试用户创建成功：${testUser.email}`);

    // 4. 创建测试资产（关联测试用户）
    const testAsset = await Asset.create({
      assetId: `ASSET_${Date.now()}`,
      name: '测试数字资产',
      type: 'digital',
      category: 'NFT',
      description: '这是一个测试用的数字资产',
      blockchain: {
        chainName: 'Ethereum',
        contractAddress: '0x1234567890abcdef1234567890abcdef12345678',
        fingerprint: `FP_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      },
      valuation: {
        currentValue: 10000,
        currency: 'CNY'
      },
      owner: testUser._id,
      attachments: ['https://example.com/asset1.jpg']
    });
    console.log(`✅ 测试资产创建成功：${testAsset.name}`);

    // 5. 更新用户的资产数量
    await User.findByIdAndUpdate(testUser._id, {
      $inc: { assetCount: 1 } // 自增1
    });
    console.log(`✅ 用户资产数量更新成功`);

    console.log('\n🎉 所有测试数据初始化完成！');
    process.exit(); // 退出脚本
  } catch (error) {
    console.error(`❌ 数据初始化失败：${error.message}`);
    process.exit(1);
  }
};

// 执行初始化
seedData();