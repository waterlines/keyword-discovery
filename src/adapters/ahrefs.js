/**
 * Ahrefs 适配器
 */

const axios = require('axios');
const BaseAdapter = require('./base');
const logger = require('../utils/logger');
const { getTrendDirection } = require('../utils/helpers');
const { config } = require('../config');
const { PLATFORMS } = require('../config/constants');

class AhrefsAdapter extends BaseAdapter {
  constructor() {
    super(PLATFORMS.AHREFS);
    this.baseUrl = 'https://api.ahrefs.com/v3';
    this.apiKey = config.apiKeys.ahrefs;
    
    // 如果没有API Key，禁用此适配器
    if (!this.apiKey) {
      this.enabled = false;
      logger.warn('Ahrefs API Key 未配置，适配器已禁用');
    }
  }

  /**
   * 验证配置
   * @returns {boolean}
   */
  validateConfig() {
    return !!this.apiKey;
  }

  /**
   * 获取趋势关键词
   * @returns {Promise<Array>}
   */
  async fetchTrendingKeywords() {
    if (!this.apiKey) {
      logger.warn('Ahrefs API Key 未配置');
      return [];
    }

    try {
      // Ahrefs API 需要种子关键词
      const seedKeywords = ['AI', '人工智能', 'ChatGPT', '新能源', '科技', '健康', '投资', '旅游'];
      const allKeywords = [];

      for (const seed of seedKeywords) {
        try {
          const keywords = await this.getKeywordIdeas(seed);
          allKeywords.push(...keywords);
        } catch (err) {
          logger.warn(`Ahrefs 种子关键词 "${seed}" 查询失败: ${err.message}`);
        }
      }

      // 去重
      const uniqueKeywords = this.deduplicateKeywords(allKeywords);
      return uniqueKeywords;
    } catch (error) {
      logger.error(`Ahrefs API 调用失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 获取关键词建议
   * @param {string} seed - 种子关键词
   * @returns {Promise<Array>}
   */
  async getKeywordIdeas(seed) {
    try {
      const response = await axios.get(`${this.baseUrl}/keywords-explorer/keyword-ideas`, {
        params: {
          select: 'keyword,volume,keyword_difficulty,traffic_potential',
          target: seed,
          location: 'cn',
          output: 'json'
        },
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        },
        timeout: 15000
      });

      if (response.data && response.data.keywords) {
        return response.data.keywords.map(item => ({
          keyword: item.keyword,
          searchVolume: item.volume || 0,
          growthRate: this.estimateGrowthRate(item.volume, item.keyword_difficulty),
          trendDirection: getTrendDirection(this.estimateGrowthRate(item.volume, item.keyword_difficulty)),
          relatedKeywords: [],
          category: 'other',
          competitionLevel: this.mapDifficulty(item.keyword_difficulty)
        }));
      }

      return [];
    } catch (error) {
      if (error.response && error.response.status === 401) {
        logger.error('Ahrefs API Key 无效');
        this.enabled = false;
      } else {
        logger.error(`Ahrefs 获取关键词建议失败: ${error.message}`);
      }
      return [];
    }
  }

  /**
   * 获取关键词详情
   * @param {string} keyword - 关键词
   * @returns {Promise<Object>}
   */
  async getKeywordInfo(keyword) {
    try {
      const response = await axios.get(`${this.baseUrl}/keywords-explorer/overview`, {
        params: {
          select: 'keyword,volume,keyword_difficulty,traffic_potential,global_volume',
          target: keyword,
          location: 'cn',
          output: 'json'
        },
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        },
        timeout: 10000
      });

      if (response.data) {
        return {
          keyword: response.data.keyword,
          searchVolume: response.data.volume || 0,
          difficulty: response.data.keyword_difficulty || 0,
          trafficPotential: response.data.traffic_potential || 0,
          globalVolume: response.data.global_volume || 0
        };
      }

      return null;
    } catch (error) {
      logger.error(`获取关键词 "${keyword}" 详情失败: ${error.message}`);
      return null;
    }
  }

  /**
   * 估算增长率
   * @param {number} volume - 搜索量
   * @param {number} difficulty - 难度
   * @returns {number}
   */
  estimateGrowthRate(volume, difficulty) {
    // 基于搜索量和难度估算增长率
    if (volume > 10000 && difficulty < 30) return 100;
    if (volume > 5000 && difficulty < 50) return 75;
    if (volume > 1000) return 50;
    return 30;
  }

  /**
   * 映射难度到竞争程度
   * @param {number} difficulty - Ahrefs关键词难度 (0-100)
   * @returns {string}
   */
  mapDifficulty(difficulty) {
    if (difficulty > 70) return 'high';
    if (difficulty > 30) return 'medium';
    return 'low';
  }

  /**
   * 关键词去重
   * @param {Array} keywords - 关键词数组
   * @returns {Array}
   */
  deduplicateKeywords(keywords) {
    const seen = new Set();
    return keywords.filter(k => {
      if (seen.has(k.keyword)) return false;
      seen.add(k.keyword);
      return true;
    });
  }
}

module.exports = AhrefsAdapter;
