const Asset = require('../models/Asset');
const csv = require('csv-parser');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

// 生成区块链指纹
const generateBlockchainFingerprint = (assetData) => {
  const dataString = JSON.stringify(assetData) + Date.now();
  return require('crypto').createHash('sha256').update(dataString).digest('hex');
};

// 批量导入资产
exports.importAssets = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: '请上传CSV文件' });
  }

  const results = [];
  const errors = [];
  const filePath = req.file.path;

  try {
    // 解析CSV文件
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        // 处理导入的数据
        const importedAssets = [];
        
        for (const item of results) {
          try {
            // 验证必要字段
            if (!item.name || !item.type || !item.category) {
              errors.push({
                item,
                error: '缺少必要字段（name, type, category）'
              });
              continue;
            }

            // 生成资产ID和指纹
            const assetId = `asset_${uuidv4()}`;
            const blockchainFingerprint = generateBlockchainFingerprint({
              ...item,
              owner: req.user._id,
              timestamp: Date.now()
            });

            // 创建资产
            const asset = await Asset.create({
              assetId,
              name: item.name,
              type: item.type,
              category: item.category,
              owner: req.user._id,
              blockchainFingerprint,
              metadata: {
                ...item,
                importedFrom: 'csv'
              },
              valuation: {
                currentValue: item.value || 0,
                currency: item.currency || 'CNY',
                lastValuationDate: Date.now()
              }
            });

            importedAssets.push(asset);
          } catch (error) {
            errors.push({
              item,
              error: error.message
            });
          }
        }

        // 删除临时文件
        fs.unlinkSync(filePath);

        res.json({
          message: `导入完成，成功导入 ${importedAssets.length} 个资产，失败 ${errors.length} 个`,
          importedCount: importedAssets.length,
          errorCount: errors.length,
          errors
        });
      });
  } catch (error) {
    console.error('导入资产错误:', error);
    res.status(500).json({ message: '资产导入失败' });
  }
};

// 导出资产
exports.exportAssets = async (req, res) => {
  try {
    const { type, status } = req.query;
    const query = { owner: req.user._id };

    // 应用筛选条件
    if (type) query.type = type;
    if (status) query.status = status;

    // 查询资产
    const assets = await Asset.find(query).sort({ updatedAt: -1 });

    // 准备导出目录
    const exportDir = path.join(__dirname, '../exports');
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir);
    }

    // 生成导出文件路径
    const fileName = `assets_export_${Date.now()}.csv`;
    const filePath = path.join(exportDir, fileName);

    // 配置CSV写入器
    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'assetId', title: '资产ID' },
        { id: 'name', title: '资产名称' },
        { id: 'type', title: '资产类型' },
        { id: 'category', title: '资产类别' },
        { id: 'currentValue', title: '当前价值' },
        { id: 'currency', title: '货币单位' },
        { id: 'status', title: '状态' },
        { id: 'lastValuationDate', title: '最后估值日期' },
        { id: 'createdAt', title: '创建时间' }
      ]
    });

    // 准备导出数据
    const records = assets.map(asset => ({
      assetId: asset.assetId,
      name: asset.name,
      type: asset.type,
      category: asset.category,
      currentValue: asset.valuation.currentValue,
      currency: asset.valuation.currency,
      status: asset.status,
      lastValuationDate: asset.valuation.lastValuationDate 
        ? new Date(asset.valuation.lastValuationDate).toISOString() 
        : '',
      createdAt: new Date(asset.createdAt).toISOString()
    }));

    // 写入CSV文件
    await csvWriter.writeRecords(records);

    // 发送文件给客户端
    res.download(filePath, fileName, (err) => {
      if (err) {
        console.error('文件下载错误:', err);
        res.status(500).json({ message: '文件导出失败' });
      }

      // 删除临时文件
      setTimeout(() => {
        fs.unlinkSync(filePath);
      }, 10000);
    });
  } catch (error) {
    console.error('导出资产错误:', error);
    res.status(500).json({ message: '资产导出失败' });
  }
};
