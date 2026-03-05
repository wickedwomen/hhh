const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  // 交易唯一标识
  transactionId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  // 交易类型
  type: {
    type: String,
    enum: ['transfer', 'exchange', 'mortgage', 'release', 'valuation'],
    required: [true, '请指定交易类型']
  },
  // 关联资产（多对多：一笔交易可能涉及多个资产）
  assets: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: [true, '请关联交易资产']
  }],
  // 交易参与方
  participants: {
    from: { // 发起方（个人/机构）
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    to: { // 接收方（个人/机构，托管时可为空）
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    institution: { // 托管机构（可选）
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  // 交易金额（交换/托管时必填）
  amount: {
    type: Number,
    min: [0, '金额不能为负数'],
    required: function () {
      return this.type === 'exchange' || this.type === 'mortgage';
    }
  },
  currency: {
    type: String,
    default: 'CNY'
  },
  // 交易状态（流程控制）
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled', 'frozen'],
    default: 'pending'
  },
  // 区块链交易信息（上链后更新）
  blockchainTx: {
    txId: { type: String, trim: true },
    blockNumber: { type: Number },
    timestamp: { type: Date }
  },
  // 交易备注
  remark: {
    type: String,
    trim: true,
    maxlength: [200, '备注最多200个字符']
  },
  // 交易时间
  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date } // 交易完成时间（状态变为completed时更新）
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// -------------------------- 模型钩子 --------------------------
// 交易完成时更新完成时间
TransactionSchema.pre('save', function (next) {
  if (this.isModified('status') && this.status === 'completed') {
    this.completedAt = Date.now();
  }
  next();
});

// -------------------------- 索引优化 --------------------------
TransactionSchema.index({ 'participants.from': 1, createdAt: -1 }); // 发起方交易记录（按时间倒序）
TransactionSchema.index({ 'participants.to': 1, createdAt: -1 }); // 接收方交易记录
TransactionSchema.index({ status: 1, createdAt: -1 }); // 按状态筛选交易
TransactionSchema.index({ 'blockchainTx.txId': 1 }); // 区块链交易哈希查询

module.exports = mongoose.model('Transaction', TransactionSchema);