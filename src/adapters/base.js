/**
 * 平台适配器基类
 */

const logger = require('../utils/logger');
const { retry } = require('../utils/helpers');

class BaseAdapter {
  constructor(name) {
    this.name = name;
    this.enabled = true;
  }

  /**
   * 获取平台名称
   * @returns {string}
   */
  getName() {
    return this.name;
  }

  /**
   * 检查适配器是否可用
   * @returns {boolean}
   */
  isEnabled() {
    return this.enabled;
  }

  /**
   * 启用/禁用适配器
   * @param {boolean} enabled
   */
  setEnabled(enabled) {
    this.enabled = enabled;
    logger.info(`适配器 ${this.name} ${enabled ? '已启用' : '已禁用'}`);
  }

  /**
   * 获取趋势关键词（子类必须实现）
   * @returns {Promise<Array>}
   */
  async fetchTrendingKeywords() {
    throw new Error('子类必须实现 fetchTrendingKeywords 方法');
  }

  /**
   * 标准化关键词数据
   * @param {Object} rawData - 原始数据
   * @returns {Object} 标准化后的数据
   */
  normalizeData(rawData) {
    return {
      keyword: rawData.keyword || '',
      searchVolume: rawData.searchVolume || 0,
      growthRate: rawData.growthRate || 0,
      sourcePlatform: this.name,
      category: rawData.category || 'other',
      trendDirection: rawData.trendDirection || 'stable',
      relatedKeywords: rawData.relatedKeywords || [],
      competitionLevel: rawData.competitionLevel || 'medium'
    };
  }

  /**
   * 带重试的获取关键词
   * @param {number} maxRetries - 最大重试次数
   * @returns {Promise<Array>}
   */
  async fetchWithRetry(maxRetries = 3) {
    if (!this.enabled) {
      logger.warn(`适配器 ${this.name} 已禁用，跳过获取`);
      return [];
    }

    try {
      logger.info(`开始从 ${this.name} 获取关键词...`);
      const keywords = await retry(
        () => this.fetchTrendingKeywords(),
        maxRetries,
        2000
      );
      
      // 标准化数据
      const normalizedKeywords = keywords.map(k => this.normalizeData(k));
      
      logger.info(`从 ${this.name} 获取到 ${normalizedKeywords.length} 个关键词`);
      return normalizedKeywords;
    } catch (error) {
      logger.error(`从 ${this.name} 获取关键词失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 验证配置（子类可覆盖）
   * @returns {boolean}
   */
  validateConfig() {
    return true;
  }
}

module.exports = BaseAdapter;
