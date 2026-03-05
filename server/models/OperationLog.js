const mongoose = require('mongoose');

const OperationLogSchema = new mongoose.Schema({
  // 操作人
  operator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // 操作类型
  operationType: {
    type: String,
    required: true,
    enum: [
      'user_register', 'user_login', 'user_role_change',
      'asset_create', 'asset_update', 'asset_status_change',
      'transaction_create', 'transaction_status_change',
      'twofactor_enable', 'twofactor_disable'
    ]
  },
  // 关联资源（可选：资产/交易）
  resource: {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset' },
    transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' }
  },
  // 操作详情（JSON格式，存储前后变化）
  details: {
    type: mongoose.Schema.Types.Mixed, // 灵活存储任意结构
    required: true
  },
  // 操作结果
  result: {
    type: String,
    enum: ['success', 'failed'],
    required: true
  },
  // 操作IP（安全审计）
  ipAddress: {
    type: String,
    trim: true
  },
  // 操作时间
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// -------------------------- 索引优化 --------------------------
TransactionSchema.index({ operator: 1, createdAt: -1 }); // 按操作人查询日志
TransactionSchema.index({ operationType: 1, createdAt: -1 }); // 按操作类型筛选
TransactionSchema.index({ 'resource.asset': 1 }); // 按资产查询操作日志
TransactionSchema.index({ 'resource.transaction': 1 }); // 按交易查询操作日志

module.exports = mongoose.model('OperationLog', OperationLogSchema);