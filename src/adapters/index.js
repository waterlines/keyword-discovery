/**
 * 适配器索引文件
 */

const GoogleTrendsAdapter = require('./google-trends');
const WeiboHotAdapter = require('./weibo-hot');
const SemrushAdapter = require('./semrush');
const AhrefsAdapter = require('./ahrefs');
const SimilarWebAdapter = require('./similarweb');
const WechatIndexAdapter = require('./wechat-index');
const BaiduIndexAdapter = require('./baidu-index');

const { PLATFORMS } = require('../config/constants');
const logger = require('../utils/logger');

// 所有适配器实例
const adapters = {
  [PLATFORMS.GOOGLE_TRENDS]: new GoogleTrendsAdapter(),
  [PLATFORMS.WEIBO_HOT]: new WeiboHotAdapter(),
  [PLATFORMS.SEMRUSH]: new SemrushAdapter(),
  [PLATFORMS.AHREFS]: new AhrefsAdapter(),
  [PLATFORMS.SIMILARWEB]: new SimilarWebAdapter(),
  [PLATFORMS.WECHAT_INDEX]: new WechatIndexAdapter(),
  [PLATFORMS.BAIDU_INDEX]: new BaiduIndexAdapter()
};

/**
 * 获取指定平台的适配器
 * @param {string} platform - 平台名称
 * @returns {BaseAdapter|null}
 */
function getAdapter(platform) {
  const adapter = adapters[platform];
  if (!adapter) {
    logger.warn(`未找到平台 "${platform}" 的适配器`);
    return null;
  }
  return adapter;
}

/**
 * 获取所有适配器
 * @returns {Object}
 */
function getAllAdapters() {
  return adapters;
}

/**
 * 获取所有启用的适配器
 * @returns {Array}
 */
function getEnabledAdapters() {
  return Object.entries(adapters)
    .filter(([_, adapter]) => adapter.isEnabled())
    .map(([platform, adapter]) => ({
      platform,
      name: adapter.getName(),
      adapter
    }));
}

/**
 * 获取适配器状态
 * @returns {Object}
 */
function getAdaptersStatus() {
  const status = {};
  
  for (const [platform, adapter] of Object.entries(adapters)) {
    status[platform] = {
      name: adapter.getName(),
      enabled: adapter.isEnabled(),
      configValid: adapter.validateConfig()
    };
  }
  
  return status;
}

/**
 * 启用/禁用适配器
 * @param {string} platform - 平台名称
 * @param {boolean} enabled - 是否启用
 */
function setAdapterEnabled(platform, enabled) {
  const adapter = adapters[platform];
  if (adapter) {
    adapter.setEnabled(enabled);
  }
}

module.exports = {
  adapters,
  getAdapter,
  getAllAdapters,
  getEnabledAdapters,
  getAdaptersStatus,
  setAdapterEnabled
};
