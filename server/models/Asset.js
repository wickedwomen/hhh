const mongoose = require('mongoose');

const AssetSchema = new mongoose.Schema({
  // 资产唯一标识（区块链指纹，与链上同步）
  assetId: {
    type: String,
    required: [true, '请生成资产唯一ID'],
    unique: true,
    trim: true
  },
  // 资产基础信息
  name: {
    type: String,
    required: [true, '请输入资产名称'],
    trim: true,
    maxlength: [100, '资产名称最多100个字符']
  },
  type: {
    type: String,
    required: [true, '请选择资产类型'],
    enum: ['digital', 'physical', 'equity', 'other'], // 数字/实体/股权/其他
    default: 'digital'
  },
  category: {
    type: String,
    required: [true, '请选择资产类别'],
    trim: true
  },
  // 资产描述（支持富文本）
  description: {
    type: String,
    trim: true,
    maxlength: [500, '资产描述最多500个字符']
  },
  // 区块链关联信息（确权核心）
  blockchain: {
    chainName: { type: String, default: 'Ethereum' }, // 所属链（以太坊/Polygon等）
    contractAddress: { type: String, trim: true }, // 智能合约地址
    txHash: { type: String, trim: true }, // 上链交易哈希
    fingerprint: { type: String, required: true, unique: true } // 资产指纹（SHA256）
  },
  // 资产估值信息
  valuation: {
    currentValue: { type: Number, required: true, min: [0, '价值不能为负数'] },
    currency: { type: String, default: 'CNY' }, // 货币单位
    lastValuationDate: { type: Date, default: Date.now },
    valuationMethod: { type: String, default: 'AI_evaluation' } // AI估值/人工估值
  },
  // 资产状态
  status: {
    type: String,
    enum: ['active', 'frozen', 'mortgaged', 'transferred', 'invalid'],
    default: 'active'
  },
  // 关联字段
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, '请指定资产所有者']
  },
  // 资产图片/凭证（URL数组）
  attachments: [{
    type: String,
    trim: true
  }],
  // 时间戳
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// -------------------------- 虚拟关联 --------------------------
// 1. 资产参与的所有交易
AssetSchema.virtual('transactions', {
  ref: 'Transaction',
  localField: '_id',
  foreignField: 'assets',
  justOne: false
});

// 2. 资产操作日志
AssetSchema.virtual('logs', {
  ref: 'OperationLog',
  localField: '_id',
  foreignField: 'asset',
  justOne: false
});

// -------------------------- 索引优化 --------------------------
AssetSchema.index({ owner: 1, status: 1 }); // 按所有者+状态查询（高频场景）
AssetSchema.index({ 'blockchain.fingerprint': 1 }); // 区块链指纹查询（确权核心）
AssetSchema.index({ 'valuation.currentValue': 1 }); // 按价值排序查询
AssetSchema.index({ type: 1, category: 1 }); // 按类型+类别筛选

module.exports = mongoose.model('Asset', AssetSchema);