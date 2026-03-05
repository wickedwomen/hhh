const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  // 基础信息
  username: {
    type: String,
    required: [true, '请输入用户名'],
    unique: true,
    trim: true,
    minlength: [3, '用户名至少3个字符'],
    maxlength: [20, '用户名最多20个字符']
  },
  email: {
    type: String,
    required: [true, '请输入邮箱'],
    unique: true,
    trim: true,
    lowercase: true,
    // 邮箱格式验证
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, '请输入有效邮箱']
  },
  password: {
    type: String,
    required: [true, '请输入密码'],
    minlength: [6, '密码至少6个字符'],
    // 查询时默认不返回密码（安全）
    select: false
  },
  // 角色权限（普通用户/管理员）
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  // 二步验证（适配speakeasy，可选启用）
  twoFactorAuth: {
    enabled: { type: Boolean, default: false },
    secret: { type: String, select: false } // 二步验证密钥（加密存储）
  },
  // 关联资产数量（冗余字段，优化查询）
  assetCount: {
    type: Number,
    default: 0
  },
  // 时间戳（自动维护）
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  // 自动添加时间戳字段
  timestamps: true,
  // 禁用_id转换为字符串（避免前端处理问题）
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// -------------------------- 模型钩子（中间件）--------------------------
// 1. 密码加密（保存/更新前自动执行）
UserSchema.pre('save', async function (next) {
  // 仅当密码被修改时才加密（避免更新其他字段时重复加密）
  if (!this.isModified('password')) return next();

  // 生成加密盐值（10为安全等级，越高越慢）
  const salt = await bcrypt.genSalt(10);
  // 加密密码
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// 2. 更新时自动维护updatedAt
UserSchema.pre('findOneAndUpdate', function (next) {
  this.set({ updatedAt: Date.now() });
  next();
});

// -------------------------- 自定义方法 --------------------------
// 1. 验证密码（对比明文密码与加密密码）
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// 2. 虚拟关联：用户的所有资产（无需存储，通过关联查询）
UserSchema.virtual('assets', {
  ref: 'Asset', // 关联的模型名
  localField: '_id', // 当前模型的关联字段
  foreignField: 'owner', // 关联模型的关联字段
  justOne: false // 一对多，返回数组
});

// 创建索引（优化查询性能）
UserSchema.index({ email: 1 }); // 邮箱查询索引
UserSchema.index({ role: 1 }); // 角色筛选索引

module.exports = mongoose.model('User', UserSchema);