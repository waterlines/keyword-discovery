/**
 * 常量定义
 */

// 支持的平台列表
const PLATFORMS = {
  GOOGLE_TRENDS: 'google_trends',
  SEMRUSH: 'semrush',
  AHREFS: 'ahrefs',
  SIMILARWEB: 'similarweb',
  WECHAT_INDEX: 'wechat_index',
  BAIDU_INDEX: 'baidu_index',
  WEIBO_HOT: 'weibo_hot'
};

// 平台显示名称
const PLATFORM_NAMES = {
  [PLATFORMS.GOOGLE_TRENDS]: 'Google Trends',
  [PLATFORMS.SEMRUSH]: 'SEMrush',
  [PLATFORMS.AHREFS]: 'Ahrefs',
  [PLATFORMS.SIMILARWEB]: 'SimilarWeb',
  [PLATFORMS.WECHAT_INDEX]: '微信指数',
  [PLATFORMS.BAIDU_INDEX]: '百度指数',
  [PLATFORMS.WEIBO_HOT]: '微博热搜'
};

// 关键词状态
const KEYWORD_STATUS = {
  PENDING: 'pending',       // 待处理
  PROCESSED: 'processed',   // 已处理
  IGNORED: 'ignored'        // 已忽略
};

// 状态显示名称
const STATUS_NAMES = {
  [KEYWORD_STATUS.PENDING]: '待处理',
  [KEYWORD_STATUS.PROCESSED]: '已处理',
  [KEYWORD_STATUS.IGNORED]: '已忽略'
};

// 趋势方向
const TREND_DIRECTION = {
  UP: 'up',         // 上升
  DOWN: 'down',     // 下降
  STABLE: 'stable'  // 平稳
};

// 趋势方向显示名称
const TREND_NAMES = {
  [TREND_DIRECTION.UP]: '上升',
  [TREND_DIRECTION.DOWN]: '下降',
  [TREND_DIRECTION.STABLE]: '平稳'
};

// 竞争程度
const COMPETITION_LEVEL = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high'
};

// 竞争程度显示名称
const COMPETITION_NAMES = {
  [COMPETITION_LEVEL.LOW]: '低',
  [COMPETITION_LEVEL.MEDIUM]: '中',
  [COMPETITION_LEVEL.HIGH]: '高'
};

// 分类/行业
const CATEGORIES = {
  TECH: 'tech',           // 科技
  FINANCE: 'finance',     // 金融
  HEALTH: 'health',       // 健康
  EDUCATION: 'education', // 教育
  ENTERTAINMENT: 'entertainment', // 娱乐
  SPORTS: 'sports',       // 体育
  TRAVEL: 'travel',       // 旅游
  FOOD: 'food',           // 美食
  FASHION: 'fashion',     // 时尚
  OTHER: 'other'          // 其他
};

// 分类显示名称
const CATEGORY_NAMES = {
  [CATEGORIES.TECH]: '科技',
  [CATEGORIES.FINANCE]: '金融',
  [CATEGORIES.HEALTH]: '健康',
  [CATEGORIES.EDUCATION]: '教育',
  [CATEGORIES.ENTERTAINMENT]: '娱乐',
  [CATEGORIES.SPORTS]: '体育',
  [CATEGORIES.TRAVEL]: '旅游',
  [CATEGORIES.FOOD]: '美食',
  [CATEGORIES.FASHION]: '时尚',
  [CATEGORIES.OTHER]: '其他'
};

// 默认筛选条件
const DEFAULT_FILTER = {
  minSearchVolume: 1000,
  maxSearchVolume: 10000,
  minGrowthRate: 50
};

// 任务状态
const TASK_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed'
};

module.exports = {
  PLATFORMS,
  PLATFORM_NAMES,
  KEYWORD_STATUS,
  STATUS_NAMES,
  TREND_DIRECTION,
  TREND_NAMES,
  COMPETITION_LEVEL,
  COMPETITION_NAMES,
  CATEGORIES,
  CATEGORY_NAMES,
  DEFAULT_FILTER,
  TASK_STATUS
};
