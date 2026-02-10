/**
 * 微博热搜适配器
 */

const axios = require('axios');
const BaseAdapter = require('./base');
const logger = require('../utils/logger');
const { getTrendDirection } = require('../utils/helpers');
const { PLATFORMS } = require('../config/constants');

class WeiboHotAdapter extends BaseAdapter {
  constructor() {
    super(PLATFORMS.WEIBO_HOT);
    this.baseUrl = 'https://weibo.com/ajax';
  }

  /**
   * 获取微博热搜列表
   * @returns {Promise<Array>}
   */
  async fetchTrendingKeywords() {
    try {
      const response = await axios.get(`${this.baseUrl}/side/hotSearch`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'application/json, text/plain, */*',
          'Referer': 'https://weibo.com'
        },
        timeout: 10000
      });

      if (response.data && response.data.ok === 1 && response.data.data) {
        const hotList = response.data.data.realtime || [];
        
        return hotList.map(item => ({
          keyword: item.note || item.word || '',
          searchVolume: this.estimateSearchVolume(item.num || item.raw_hot || 0),
          growthRate: this.estimateGrowthRate(item.realpos || 0),
          trendDirection: getTrendDirection(this.estimateGrowthRate(item.realpos || 0)),
          relatedKeywords: [],
          category: this.mapCategory(item.category || ''),
          competitionLevel: this.estimateCompetition(item.num || 0)
        }));
      }

      return [];
    } catch (error) {
      logger.error(`微博热搜获取失败: ${error.message}`);
      
      // 如果API失败，尝试备用方法
      return this.fetchTrendingKeywordsFallback();
    }
  }

  /**
   * 备用方法：通过其他接口获取热搜
   * @returns {Promise<Array>}
   */
  async fetchTrendingKeywordsFallback() {
    try {
      // 使用公开的热搜数据接口
      const response = await axios.get('https://api.weibo.cn/2/guest/search/hotword', {
        headers: {
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15'
        },
        timeout: 10000
      });

      if (response.data && response.data.data) {
        return response.data.data.map((item, index) => ({
          keyword: item.word || '',
          searchVolume: this.estimateSearchVolumeFromRank(index + 1),
          growthRate: 50 + Math.random() * 100, // 估算增长率
          trendDirection: 'up',
          relatedKeywords: [],
          category: 'other',
          competitionLevel: 'medium'
        }));
      }

      return [];
    } catch (error) {
      logger.error(`微博热搜备用方法也失败: ${error.message}`);
      return [];
    }
  }

  /**
   * 估算搜索量
   * @param {number} hotValue - 热度值
   * @returns {number}
   */
  estimateSearchVolume(hotValue) {
    // 微博热度值通常在几十万到几千万
    // 转换为估算的搜索量
    if (hotValue > 1000000) return Math.round(hotValue / 100);
    if (hotValue > 100000) return Math.round(hotValue / 50);
    return Math.round(hotValue / 10);
  }

  /**
   * 根据排名估算搜索量
   * @param {number} rank - 排名
   * @returns {number}
   */
  estimateSearchVolumeFromRank(rank) {
    // 排名越靠前，搜索量越高
    if (rank <= 3) return 50000 + Math.round(Math.random() * 50000);
    if (rank <= 10) return 20000 + Math.round(Math.random() * 30000);
    if (rank <= 30) return 5000 + Math.round(Math.random() * 15000);
    return 1000 + Math.round(Math.random() * 4000);
  }

  /**
   * 估算增长率
   * @param {number} realpos - 实时位置变化
   * @returns {number}
   */
  estimateGrowthRate(realpos) {
    if (realpos > 100) return 200;
    if (realpos > 50) return 150;
    if (realpos > 10) return 100;
    if (realpos > 0) return 75;
    return 50;
  }

  /**
   * 映射分类
   * @param {string} category - 微博分类
   * @returns {string}
   */
  mapCategory(category) {
    const categoryMap = {
      '娱乐': 'entertainment',
      '体育': 'sports',
      '财经': 'finance',
      '科技': 'tech',
      '游戏': 'entertainment',
      '健康': 'health',
      '教育': 'education',
      '旅游': 'travel',
      '美食': 'food'
    };

    return categoryMap[category] || 'other';
  }

  /**
   * 估算竞争程度
   * @param {number} hotValue - 热度值
   * @returns {string}
   */
  estimateCompetition(hotValue) {
    if (hotValue > 500000) return 'high';
    if (hotValue > 100000) return 'medium';
    return 'low';
  }
}

module.exports = WeiboHotAdapter;
