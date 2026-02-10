/**
 * 数据库模块 - 使用 sql.js (纯JavaScript实现)
 */

const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const { config } = require('../config');
const logger = require('../utils/logger');
const { generateId, formatDate } = require('../utils/helpers');

// 数据库实例
let db = null;
let dbPath = null;

/**
 * 初始化数据库
 */
async function initDatabase() {
  const SQL = await initSqlJs();
  
  // 确保数据目录存在
  dbPath = path.resolve(config.database.path);
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // 尝试加载现有数据库
  if (fs.existsSync(dbPath)) {
    try {
      const fileBuffer = fs.readFileSync(dbPath);
      db = new SQL.Database(fileBuffer);
      logger.info('数据库加载成功');
    } catch (error) {
      logger.warn('加载数据库失败，创建新数据库');
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
  }

  // 初始化表
  initTables();
  
  return db;
}

/**
 * 保存数据库到文件
 */
function saveDatabase() {
  if (db && dbPath) {
    try {
      const data = db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(dbPath, buffer);
    } catch (error) {
      logger.error(`保存数据库失败: ${error.message}`);
    }
  }
}

/**
 * 初始化数据库表
 */
function initTables() {
  // 关键词表
  db.run(`
    CREATE TABLE IF NOT EXISTS keywords (
      id TEXT PRIMARY KEY,
      keyword TEXT NOT NULL,
      search_volume INTEGER DEFAULT 0,
      growth_rate REAL DEFAULT 0,
      source_platform TEXT NOT NULL,
      category TEXT DEFAULT 'other',
      trend_direction TEXT DEFAULT 'stable',
      discovery_time TEXT NOT NULL,
      last_updated TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      related_keywords TEXT,
      competition_level TEXT DEFAULT 'medium',
      feishu_record_id TEXT,
      UNIQUE(keyword, source_platform)
    )
  `);

  // 任务表
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      started_at TEXT,
      completed_at TEXT,
      result TEXT,
      error TEXT,
      created_at TEXT NOT NULL
    )
  `);

  // 平台快照表（用于计算增长率）
  db.run(`
    CREATE TABLE IF NOT EXISTS platform_snapshots (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      keyword TEXT NOT NULL,
      search_volume INTEGER DEFAULT 0,
      snapshot_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(platform, keyword, snapshot_date)
    )
  `);

  // 创建索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_keywords_keyword ON keywords(keyword)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_keywords_source ON keywords(source_platform)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_keywords_status ON keywords(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_keywords_discovery ON keywords(discovery_time)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_snapshots_platform_keyword ON platform_snapshots(platform, keyword)`);

  saveDatabase();
  logger.info('数据库表初始化完成');
}

/**
 * 执行查询并返回所有结果
 */
function queryAll(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    if (params.length > 0) {
      stmt.bind(params);
    }
    const results = [];
    while (stmt.step()) {
      const row = stmt.getAsObject();
      results.push(row);
    }
    stmt.free();
    return results;
  } catch (error) {
    logger.error(`查询失败: ${error.message}`);
    return [];
  }
}

/**
 * 执行查询并返回单个结果
 */
function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

/**
 * 执行SQL语句
 */
function execute(sql, params = []) {
  try {
    db.run(sql, params);
    saveDatabase();
    return { success: true };
  } catch (error) {
    logger.error(`执行SQL失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 关键词相关操作
const KeywordModel = {
  /**
   * 创建或更新关键词
   */
  upsert(keywordData) {
    const now = formatDate(new Date());
    const id = keywordData.id || generateId();
    
    // 先检查是否存在
    const existing = queryOne(
      'SELECT id FROM keywords WHERE keyword = ? AND source_platform = ?',
      [keywordData.keyword, keywordData.sourcePlatform]
    );

    if (existing) {
      // 更新
      execute(`
        UPDATE keywords SET
          search_volume = ?,
          growth_rate = ?,
          trend_direction = ?,
          last_updated = ?,
          competition_level = ?
        WHERE id = ?
      `, [
        keywordData.searchVolume || 0,
        keywordData.growthRate || 0,
        keywordData.trendDirection || 'stable',
        now,
        keywordData.competitionLevel || 'medium',
        existing.id
      ]);
      return existing.id;
    } else {
      // 插入
      execute(`
        INSERT INTO keywords (
          id, keyword, search_volume, growth_rate, source_platform,
          category, trend_direction, discovery_time, last_updated,
          status, notes, related_keywords, competition_level
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        id,
        keywordData.keyword,
        keywordData.searchVolume || 0,
        keywordData.growthRate || 0,
        keywordData.sourcePlatform,
        keywordData.category || 'other',
        keywordData.trendDirection || 'stable',
        keywordData.discoveryTime || now,
        now,
        keywordData.status || 'pending',
        keywordData.notes || '',
        keywordData.relatedKeywords || '',
        keywordData.competitionLevel || 'medium'
      ]);
      return id;
    }
  },

  /**
   * 批量插入关键词
   */
  batchUpsert(keywords) {
    for (const item of keywords) {
      this.upsert(item);
    }
  },

  /**
   * 根据ID查找
   */
  findById(id) {
    return queryOne('SELECT * FROM keywords WHERE id = ?', [id]);
  },

  /**
   * 根据关键词查找
   */
  findByKeyword(keyword) {
    return queryAll('SELECT * FROM keywords WHERE keyword = ?', [keyword]);
  },

  /**
   * 获取所有关键词
   */
  findAll(options = {}) {
    let sql = 'SELECT * FROM keywords WHERE 1=1';
    const params = [];

    if (options.status) {
      sql += ' AND status = ?';
      params.push(options.status);
    }

    if (options.platform) {
      sql += ' AND source_platform = ?';
      params.push(options.platform);
    }

    if (options.category) {
      sql += ' AND category = ?';
      params.push(options.category);
    }

    if (options.competition) {
      sql += ' AND competition_level = ?';
      params.push(options.competition);
    }

    if (options.search) {
      sql += ' AND (keyword LIKE ? OR related_keywords LIKE ? OR notes LIKE ?)';
      const searchPattern = `%${options.search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    if (options.minVolume !== undefined) {
      sql += ' AND search_volume >= ?';
      params.push(options.minVolume);
    }

    if (options.maxVolume !== undefined) {
      sql += ' AND search_volume <= ?';
      params.push(options.maxVolume);
    }

    if (options.minGrowth !== undefined) {
      sql += ' AND growth_rate >= ?';
      params.push(options.minGrowth);
    }

    if (options.maxGrowth !== undefined) {
      sql += ' AND growth_rate <= ?';
      params.push(options.maxGrowth);
    }

    sql += ' ORDER BY discovery_time DESC';

    if (options.limit) {
      sql += ' LIMIT ?';
      params.push(options.limit);
    }

    if (options.offset) {
      sql += ' OFFSET ?';
      params.push(options.offset);
    }

    return queryAll(sql, params);
  },

  /**
   * 获取关键词总数
   */
  count(options = {}) {
    let sql = 'SELECT COUNT(*) as count FROM keywords WHERE 1=1';
    const params = [];

    if (options.status) {
      sql += ' AND status = ?';
      params.push(options.status);
    }

    if (options.platform) {
      sql += ' AND source_platform = ?';
      params.push(options.platform);
    }

    if (options.category) {
      sql += ' AND category = ?';
      params.push(options.category);
    }

    if (options.competition) {
      sql += ' AND competition_level = ?';
      params.push(options.competition);
    }

    if (options.search) {
      sql += ' AND (keyword LIKE ? OR related_keywords LIKE ? OR notes LIKE ?)';
      const searchPattern = `%${options.search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    if (options.minVolume !== undefined) {
      sql += ' AND search_volume >= ?';
      params.push(options.minVolume);
    }

    if (options.maxVolume !== undefined) {
      sql += ' AND search_volume <= ?';
      params.push(options.maxVolume);
    }

    if (options.minGrowth !== undefined) {
      sql += ' AND growth_rate >= ?';
      params.push(options.minGrowth);
    }

    if (options.maxGrowth !== undefined) {
      sql += ' AND growth_rate <= ?';
      params.push(options.maxGrowth);
    }

    const result = queryOne(sql, params);
    return result ? result.count : 0;
  },

  /**
   * 更新关键词状态
   */
  updateStatus(id, status) {
    const now = formatDate(new Date());
    return execute('UPDATE keywords SET status = ?, last_updated = ? WHERE id = ?', [status, now, id]);
  },

  /**
   * 更新关键词信息
   */
  updateInfo(id, data) {
    const keyword = this.findById(id);
    if (!keyword) return null;
    
    const now = formatDate(new Date());
    const updates = [];
    const params = [];
    
    if (data.category !== undefined) {
      updates.push('category = ?');
      params.push(data.category);
    }
    if (data.notes !== undefined) {
      updates.push('notes = ?');
      params.push(data.notes);
    }
    if (data.competition_level !== undefined) {
      updates.push('competition_level = ?');
      params.push(data.competition_level);
    }
    if (data.related_keywords !== undefined) {
      updates.push('related_keywords = ?');
      params.push(data.related_keywords);
    }
    
    if (updates.length === 0) return keyword;
    
    updates.push('last_updated = ?');
    params.push(now);
    params.push(id);
    
    execute(`UPDATE keywords SET ${updates.join(', ')} WHERE id = ?`, params);
    return this.findById(id);
  },

  /**
   * 批量更新关键词信息
   */
  batchUpdateInfo(ids, data) {
    let count = 0;
    for (const id of ids) {
      const result = this.updateInfo(id, data);
      if (result) count++;
    }
    return count;
  },

  /**
   * 批量删除关键词
   */
  batchDelete(ids) {
    let count = 0;
    for (const id of ids) {
      const result = this.delete(id);
      if (result.success !== false) count++;
    }
    return count;
  },

  /**
   * 更新飞书记录ID
   */
  updateFeishuRecordId(id, recordId) {
    return execute('UPDATE keywords SET feishu_record_id = ? WHERE id = ?', [recordId, id]);
  },

  /**
   * 获取待同步到飞书的关键词
   */
  findPendingSync() {
    return queryAll('SELECT * FROM keywords WHERE feishu_record_id IS NULL AND status != ?', ['ignored']);
  },

  /**
   * 删除关键词
   */
  delete(id) {
    return execute('DELETE FROM keywords WHERE id = ?', [id]);
  },

  /**
   * 获取统计数据
   */
  getStats() {
    const today = formatDate(new Date(), 'YYYY-MM-DD');
    
    return {
      total: queryOne('SELECT COUNT(*) as count FROM keywords')?.count || 0,
      pending: queryOne('SELECT COUNT(*) as count FROM keywords WHERE status = ?', ['pending'])?.count || 0,
      processed: queryOne('SELECT COUNT(*) as count FROM keywords WHERE status = ?', ['processed'])?.count || 0,
      today: queryOne('SELECT COUNT(*) as count FROM keywords WHERE date(discovery_time) = ?', [today])?.count || 0,
      byPlatform: queryAll('SELECT source_platform, COUNT(*) as count FROM keywords GROUP BY source_platform')
    };
  }
};

// 任务相关操作
const TaskModel = {
  /**
   * 创建任务
   */
  create(taskData) {
    const id = generateId();
    const now = formatDate(new Date());
    
    execute(`
      INSERT INTO tasks (id, type, status, created_at)
      VALUES (?, ?, ?, ?)
    `, [id, taskData.type, 'pending', now]);
    
    return id;
  },

  /**
   * 开始任务
   */
  start(id) {
    const now = formatDate(new Date());
    return execute('UPDATE tasks SET status = ?, started_at = ? WHERE id = ?', ['running', now, id]);
  },

  /**
   * 完成任务
   */
  complete(id, result) {
    const now = formatDate(new Date());
    return execute('UPDATE tasks SET status = ?, completed_at = ?, result = ? WHERE id = ?', 
      ['completed', now, JSON.stringify(result), id]);
  },

  /**
   * 任务失败
   */
  fail(id, error) {
    const now = formatDate(new Date());
    return execute('UPDATE tasks SET status = ?, completed_at = ?, error = ? WHERE id = ?', 
      ['failed', now, error, id]);
  },

  /**
   * 获取最近的任务
   */
  findRecent(limit = 10) {
    return queryAll('SELECT * FROM tasks ORDER BY created_at DESC LIMIT ?', [limit]);
  },

  /**
   * 获取运行中的任务
   */
  findRunning() {
    return queryAll('SELECT * FROM tasks WHERE status = ?', ['running']);
  }
};

// 平台快照相关操作
const SnapshotModel = {
  /**
   * 保存快照
   */
  save(platform, keyword, searchVolume) {
    const id = generateId();
    const now = formatDate(new Date());
    const snapshotDate = formatDate(new Date(), 'YYYY-MM-DD');
    
    // 使用 INSERT OR IGNORE
    execute(`
      INSERT OR IGNORE INTO platform_snapshots (id, platform, keyword, search_volume, snapshot_date, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [id, platform, keyword, searchVolume, snapshotDate, now]);
  },

  /**
   * 获取关键词的历史快照
   */
  getHistory(platform, keyword, days = 7) {
    return queryAll(`
      SELECT * FROM platform_snapshots 
      WHERE platform = ? AND keyword = ?
      ORDER BY snapshot_date DESC
      LIMIT ?
    `, [platform, keyword, days]);
  },

  /**
   * 获取上周的快照（用于计算增长率）
   */
  getLastWeekSnapshot(platform, keyword) {
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);
    const snapshotDate = formatDate(lastWeek, 'YYYY-MM-DD');
    
    return queryOne(`
      SELECT * FROM platform_snapshots 
      WHERE platform = ? AND keyword = ? AND snapshot_date = ?
    `, [platform, keyword, snapshotDate]);
  }
};

// 导出初始化函数和模型
module.exports = {
  initDatabase,
  saveDatabase,
  KeywordModel,
  TaskModel,
  SnapshotModel
};
