const Asset = require('../models/Asset');
const Transaction = require('../models/Transaction');
const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');

// 生成区块链指纹
const generateBlockchainFingerprint = (assetData) => {
  // 实际项目中应使用加密哈希算法
  const dataString = JSON.stringify(assetData) + Date.now();
  return require('crypto').createHash('sha256').update(dataString).digest('hex');
};

// 创建新资产
exports.createAsset = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { name, type, category, metadata } = req.body;
    
    // 生成唯一资产ID和区块链指纹
    const assetId = `asset_${uuidv4()}`;
    const blockchainFingerprint = generateBlockchainFingerprint({
      name, type, category, owner: req.user._id, timestamp: Date.now()
    });

    // 创建资产
    const asset = await Asset.create({
      assetId,
      name,
      type,
      category,
      owner: req.user._id,
      blockchainFingerprint,
      metadata: metadata || {}
    });

    res.status(201).json(asset);
  } catch (error) {
    console.error('创建资产错误:', error);
    res.status(500).json({ message: '创建资产失败' });
  }
};

// 获取用户资产列表
exports.getUserAssets = async (req, res) => {
  try {
    const { type, status, page = 1, limit = 10 } = req.query;
    const query = { owner: req.user._id };

    // 应用筛选条件
    if (type) query.type = type;
    if (status) query.status = status;

    // 计算分页
    const skip = (page - 1) * limit;

    // 查询资产
    const assets = await Asset.find(query)
      .skip(skip)
      .limit(Number(limit))
      .sort({ updatedAt: -1 });

    // 获取总数
    const total = await Asset.countDocuments(query);

    res.json({
      assets,
      page: Number(page),
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    console.error('获取资产列表错误:', error);
    res.status(500).json({ message: '获取资产失败' });
  }
};

// 资产估值更新
exports.updateAssetValuation = async (req, res) => {
  const { assetId, value, currency = 'CNY' } = req.body;

  try {
    // 查找资产并验证所有权
    const asset = await Asset.findOne({ 
      assetId, 
      owner: req.user._id 
    });

    if (!asset) {
      return res.status(404).json({ message: '资产不存在或无权访问' });
    }

    // 更新估值
    asset.valuation = {
      currentValue: value,
      currency,
      lastValuationDate: Date.now()
    };
    asset.updatedAt = Date.now();
    await asset.save();

    // 创建估值交易记录
    const transaction = await Transaction.create({
      transactionId: `tx_${uuidv4()}`,
      type: 'valuation',
      assets: [asset._id],
      from: req.user._id,
      amount: value,
      currency,
      status: 'completed',
      details: {
        previousValue: asset.valuation.currentValue,
        newValue: value
      }
    });

    // 将交易添加到资产历史
    asset.transactionHistory.push(transaction._id);
    await asset.save();

    res.json({
      asset,
      transaction
    });
  } catch (error) {
    console.error('更新资产估值错误:', error);
    res.status(500).json({ message: '更新资产估值失败' });
  }
};

// 资产转移
exports.transferAsset = async (req, res) => {
  const { assetId, recipientId } = req.body;

  try {
    // 查找资产并验证所有权
    const asset = await Asset.findOne({ 
      assetId, 
      owner: req.user._id,
      status: 'active'
    });

    if (!asset) {
      return res.status(404).json({ message: '资产不存在、已锁定或无权访问' });
    }

    // 验证接收者存在
    const recipientExists = await User.exists({ _id: recipientId });
    if (!recipientExists) {
      return res.status(404).json({ message: '接收者不存在' });
    }

    // 创建转移交易
    const transaction = await Transaction.create({
      transactionId: `tx_${uuidv4()}`,
      type: 'transfer',
      assets: [asset._id],
      from: req.user._id,
      to: recipientId,
      status: 'pending',
      details: {
        assetName: asset.name,
        assetId: asset.assetId
      }
    });

    // 更新资产状态
    asset.status = 'locked';
    asset.transactionHistory.push(transaction._id);
    await asset.save();

    // 在实际项目中，这里应该触发区块链交易

    res.json({
      message: '资产转移已发起',
      transaction,
      asset
    });
  } catch (error) {
    console.error('资产转移错误:', error);
    res.status(500).json({ message: '资产转移失败' });
  }
};
