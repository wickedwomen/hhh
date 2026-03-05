const express = require('express');
const router = express.Router();
const User = require('../models/User');

// 获取所有用户（仅管理员可访问）
router.get('/', async (req, res) => {
  try {
    const users = await User.find({}).populate('assets', 'name type valuation.currentValue'); // 关联查询资产
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '查询用户失败'
    });
  }
});

module.exports = router;