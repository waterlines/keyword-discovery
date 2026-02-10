/**
 * 配置管理模块
 */

require('dotenv').config();
const { DEFAULT_FILTER } = require('./constants');

const config = {
  // 服务器配置
  server: {
    port: parseInt(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || 'development'
  },

  // 数据库配置
  database: {
    path: process.env.DATABASE_PATH || './data/keywords.db'
  },

  // 筛选条件
  filter: {
    minSearchVolume: parseInt(process.env.MIN_SEARCH_VOLUME) || DEFAULT_FILTER.minSearchVolume,
    maxSearchVolume: parseInt(process.env.MAX_SEARCH_VOLUME) || DEFAULT_FILTER.maxSearchVolume,
    minGrowthRate: parseInt(process.env.MIN_GROWTH_RATE) || DEFAULT_FILTER.minGrowthRate
  },

  // API密钥配置
  apiKeys: {
    semrush: process.env.SEMRUSH_API_KEY || '',
    ahrefs: process.env.AHREFS_API_KEY || '',
    similarweb: process.env.SIMILARWEB_API_KEY || '',
    googleTrendsProxy: process.env.GOOGLE_TRENDS_PROXY || ''
  },

  // Cookie配置（用于需要登录的平台）
  cookies: {
    wechatIndex: process.env.WECHAT_INDEX_COOKIE || '',
    baiduIndex: process.env.BAIDU_INDEX_COOKIE || ''
  },

  // 飞书配置
  feishu: {
    appId: process.env.FEISHU_APP_ID || '',
    appSecret: process.env.FEISHU_APP_SECRET || '',
    tableId: process.env.FEISHU_TABLE_ID || '',
    appToken: process.env.FEISHU_APP_TOKEN || ''
  },

  // 定时任务配置
  scheduler: {
    cron: process.env.SCHEDULE_CRON || '0 */2 * * *' // 默认每2小时执行一次
  },

  // 日志配置
  logging: {
    level: process.env.LOG_LEVEL || 'info'
  }
};

/**
 * 验证必要的配置是否存在
 * @returns {Object} 验证结果
 */
function validateConfig() {
  const errors = [];

  // 检查飞书配置（如果需要同步到飞书）
  if (config.feishu.appId && !config.feishu.appSecret) {
    errors.push('飞书配置不完整：缺少 FEISHU_APP_SECRET');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * 获取配置
 * @param {string} key - 配置键，支持点分隔符，如 'server.port'
 * @returns {*} 配置值
 */
function get(key) {
  const keys = key.split('.');
  let value = config;
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      return undefined;
    }
  }
  
  return value;
}

module.exports = {
  config,
  validateConfig,
  get
};
