const Web3 = require('web3');
const { Transaction } = require('../models/Transaction');
const { Asset } = require('../models/Asset');

// 初始化Web3连接
let web3;
let contract;

// 配置区块链连接
const initBlockchainConnection = () => {
  try {
    // 连接到以太坊节点（可以是本地节点或Infura等服务）
    web3 = new Web3(process.env.BLOCKCHAIN_NODE_URL);
    
    // 资产合约ABI（简化版）
    const assetContractABI = [
      {
        "constant": false,
        "inputs": [
          { "name": "assetId", "type": "string" },
          { "name": "fingerprint", "type": "string" },
          { "name": "owner", "type": "address" }
        ],
        "name": "registerAsset",
        "outputs": [{ "name": "", "type": "bool" }],
        "type": "function"
      },
      {
        "constant": false,
        "inputs": [
          { "name": "assetId", "type": "string" },
          { "name": "newOwner", "type": "address" }
        ],
        "name": "transferAsset",
        "outputs": [{ "name": "", "type": "bool" }],
        "type": "function"
      },
      {
        "constant": true,
        "inputs": [{ "name": "assetId", "type": "string" }],
        "name": "getAssetOwner",
        "outputs": [{ "name": "", "type": "address" }],
        "type": "function"
      }
    ];
    
    // 初始化合约实例
    contract = new web3.eth.Contract(
      assetContractABI,
      process.env.ASSET_CONTRACT_ADDRESS
    );
    
    console.log('区块链连接初始化成功');
    return true;
  } catch (error) {
    console.error('区块链连接初始化失败:', error);
    return false;
  }
};

// 注册资产到区块链
const registerAssetOnBlockchain = async (asset) => {
  try {
    // 获取部署者账户
    const accounts = await web3.eth.getAccounts();
    const deployerAccount = accounts[0];
    
    // 调用合约方法注册资产
    const result = await contract.methods
      .registerAsset(asset.assetId, asset.blockchainFingerprint, deployerAccount)
      .send({ from: deployerAccount });
    
    // 更新资产记录的区块链交易ID
    asset.blockchainTxId = result.transactionHash;
    await asset.save();
    
    return {
      success: true,
      transactionHash: result.transactionHash
    };
  } catch (error) {
    console.error('区块链资产注册失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// 在区块链上转移资产所有权
const transferAssetOnBlockchain = async (transaction) => {
  try {
    // 获取相关资产
    const asset = await Asset.findById(transaction.assets[0]);
    if (!asset) {
      return {
        success: false,
        error: '资产不存在'
      };
    }
    
    // 获取账户
    const accounts = await web3.eth.getAccounts();
    const fromAccount = accounts[0]; // 在实际项目中应映射到实际用户的区块链地址
    const toAccount = accounts[1]; // 接收者地址
    
    // 调用合约转移资产
    const result = await contract.methods
      .transferAsset(asset.assetId, toAccount)
      .send({ from: fromAccount });
    
    // 更新交易记录
    transaction.blockchainTxId = result.transactionHash;
    transaction.status = 'completed';
    await transaction.save();
    
    // 更新资产所有者和状态
    asset.owner = transaction.to;
    asset.status = 'active';
    await asset.save();
    
    return {
      success: true,
      transactionHash: result.transactionHash
    };
  } catch (error) {
    console.error('区块链资产转移失败:', error);
    
    // 更新交易状态为失败
    transaction.status = 'failed';
    transaction.details.error = error.message;
    await transaction.save();
    
    return {
      success: false,
      error: error.message
    };
  }
};

// 验证资产所有权
const verifyAssetOwnership = async (assetId, userId) => {
  try {
    // 在实际项目中，userId应映射到区块链地址
    const accounts = await web3.eth.getAccounts();
    const userAddress = accounts[0];
    
    // 从合约获取资产所有者
    const ownerAddress = await contract.methods.getAssetOwner(assetId).call();
    
    return ownerAddress.toLowerCase() === userAddress.toLowerCase();
  } catch (error) {
    console.error('资产所有权验证失败:', error);
    return false;
  }
};

module.exports = {
  initBlockchainConnection,
  registerAssetOnBlockchain,
  transferAssetOnBlockchain,
  verifyAssetOwnership
};
