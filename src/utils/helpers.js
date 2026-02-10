/**
 * 辅助函数模块
 */

const { v4: uuidv4 } = require('uuid');

/**
 * 生成唯一ID
 * @returns {string} UUID
 */
function generateId() {
  return uuidv4();
}

/**
 * 延迟执行
 * @param {number} ms - 延迟毫秒数
 * @returns {Promise}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 格式化日期
 * @param {Date} date - 日期对象
 * @param {string} format - 格式字符串
 * @returns {string} 格式化后的日期字符串
 */
function formatDate(date, format = 'YYYY-MM-DD HH:mm:ss') {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

/**
 * 计算增长率
 * @param {number} current - 当前值
 * @param {number} previous - 之前的值
 * @returns {number} 增长率百分比
 */
function calculateGrowthRate(current, previous) {
  if (!previous || previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * 判断趋势方向
 * @param {number} growthRate - 增长率
 * @returns {string} 趋势方向
 */
function getTrendDirection(growthRate) {
  if (growthRate > 10) return 'up';
  if (growthRate < -10) return 'down';
  return 'stable';
}

/**
 * 标准化关键词（去除空格、转小写等）
 * @param {string} keyword - 关键词
 * @returns {string} 标准化后的关键词
 */
function normalizeKeyword(keyword) {
  return keyword
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * 关键词是否匹配筛选条件
 * @param {Object} keywordData - 关键词数据
 * @param {Object} filter - 筛选条件
 * @returns {boolean} 是否匹配
 */
function matchesFilter(keywordData, filter) {
  const { searchVolume, growthRate } = keywordData;
  const { minSearchVolume, maxSearchVolume, minGrowthRate } = filter;

  // 检查搜索量范围
  if (searchVolume < minSearchVolume || searchVolume > maxSearchVolume) {
    return false;
  }

  // 检查增长率
  if (growthRate < minGrowthRate) {
    return false;
  }

  return true;
}

/**
 * 重试函数
 * @param {Function} fn - 要执行的函数
 * @param {number} maxRetries - 最大重试次数
 * @param {number} delay - 重试间隔（毫秒）
 * @returns {Promise} 函数执行结果
 */
async function retry(fn, maxRetries = 3, delay = 1000) {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        await sleep(delay * (i + 1)); // 递增延迟
      }
    }
  }
  
  throw lastError;
}

/**
 * 批量处理数组
 * @param {Array} array - 要处理的数组
 * @param {Function} asyncFn - 异步处理函数
 * @param {number} batchSize - 批次大小
 * @returns {Promise<Array>} 处理结果数组
 */
async function batchProcess(array, asyncFn, batchSize = 5) {
  const results = [];
  
  for (let i = 0; i < array.length; i += batchSize) {
    const batch = array.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(item => asyncFn(item)));
    results.push(...batchResults);
  }
  
  return results;
}

/**
 * 去重数组（根据指定字段）
 * @param {Array} array - 数组
 * @param {string} key - 去重字段
 * @returns {Array} 去重后的数组
 */
function uniqueBy(array, key) {
  const seen = new Set();
  return array.filter(item => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
}

module.exports = {
  generateId,
  sleep,
  formatDate,
  calculateGrowthRate,
  getTrendDirection,
  normalizeKeyword,
  matchesFilter,
  retry,
  batchProcess,
  uniqueBy
};
