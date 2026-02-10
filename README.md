新词发现工具 Pony一次性生成搞定，实在是强👍

# 新词发现工具

基于哥飞公众号的SEO关键词挖掘理念，开发的一个自动化工具，用于从多个平台发现搜索量上升且有潜力的新词，并自动同步到飞书表格进行管理。

## 功能特点

- 🔍 **多平台数据源**：支持 Google Trends、微博热搜、SEMrush、Ahrefs、SimilarWeb、微信指数、百度指数
- 📊 **智能筛选**：根据搜索量范围和增长率自动筛选有潜力的新词
- 🔄 **自动同步**：支持自动同步到飞书多维表格
- ⏰ **定时任务**：支持定时自动抓取关键词
- 📱 **Web界面**：提供直观的管理界面

## 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
npm install

# 安装前端依赖
cd frontend && npm install && cd ..
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并填写必要的配置：

```bash
cp .env.example .env
```

主要配置项：

| 配置项 | 说明 |
|--------|------|
| PORT | 服务端口，默认 3000 |
| MIN_SEARCH_VOLUME | 最小搜索量，默认 1000 |
| MAX_SEARCH_VOLUME | 最大搜索量，默认 10000 |
| MIN_GROWTH_RATE | 最小增长率(%)，默认 50 |
| SEMRUSH_API_KEY | SEMrush API 密钥 |
| AHREFS_API_KEY | Ahrefs API 密钥 |
| FEISHU_APP_ID | 飞书应用 ID |
| FEISHU_APP_SECRET | 飞书应用密钥 |
| SCHEDULE_CRON | 定时任务 Cron 表达式 |

### 3. 构建前端

```bash
npm run build
```

### 4. 启动服务

```bash
# 生产模式
npm start

# 开发模式（需要单独启动前端开发服务器）
npm run dev
# 另一个终端
npm run frontend:dev
```

访问 http://localhost:3000 即可使用。

## 项目结构

```
keyword-discovery/
├── src/                    # 后端代码
│   ├── index.js           # 入口文件
│   ├── config/            # 配置管理
│   ├── adapters/          # 平台适配器
│   ├── services/          # 业务服务
│   ├── models/            # 数据模型
│   ├── routes/            # API 路由
│   └── utils/             # 工具函数
├── frontend/              # 前端代码
│   ├── src/
│   │   ├── App.jsx        # 主应用
│   │   ├── pages/         # 页面组件
│   │   └── services/      # API 服务
│   └── package.json
├── public/                # 静态文件（构建后）
├── data/                  # 数据库文件
└── logs/                  # 日志文件
```

## API 接口

### 关键词相关

- `GET /api/keywords` - 获取关键词列表
- `GET /api/keywords/stats` - 获取统计数据
- `GET /api/keywords/:id` - 获取关键词详情
- `PUT /api/keywords/:id/status` - 更新关键词状态
- `DELETE /api/keywords/:id` - 删除关键词
- `POST /api/keywords/fetch` - 手动获取关键词
- `POST /api/keywords/sync` - 同步到飞书
- `GET /api/keywords/export` - 导出关键词

### 任务相关

- `GET /api/tasks` - 获取任务列表
- `GET /api/tasks/scheduler` - 获取定时任务状态
- `POST /api/tasks/scheduler/start` - 启动定时任务
- `POST /api/tasks/scheduler/stop` - 停止定时任务
- `POST /api/tasks/trigger` - 手动触发任务

### 设置相关

- `GET /api/settings` - 获取所有设置
- `PUT /api/settings/filter` - 更新筛选条件
- `PUT /api/settings/adapter/:platform` - 启用/禁用适配器
- `POST /api/settings/feishu/test` - 测试飞书连接

## 平台适配器说明

| 平台 | API类型 | 难度 | 说明 |
|------|---------|------|------|
| Google Trends | 非官方API | 中 | 使用 google-trends-api 库 |
| 微博热搜 | 公开数据 | 低 | 可直接爬取热搜页面 |
| SEMrush | 官方API | 低 | 需要 API Key |
| Ahrefs | 官方API | 低 | 需要 API Key |
| SimilarWeb | 官方API | 低 | 需要 API Key |
| 微信指数 | 非官方 | 高 | 需要 Cookie 或第三方服务 |
| 百度指数 | 非官方 | 高 | 需要 Cookie 或第三方服务 |

## 飞书配置

1. 在飞书开放平台创建企业自建应用
2. 开通多维表格权限
3. 创建多维表格并获取 App Token 和 Table ID
4. 将配置信息填入 `.env` 文件

## 筛选标准

默认筛选条件：
- 搜索量范围：1,000 - 10,000
- 周环比增长率：> 50%

可在设置页面或 `.env` 文件中修改。

## 开发说明

### 技术栈

**后端：**
- Node.js + Express
- SQLite (better-sqlite3)
- node-cron (定时任务)
- winston (日志)

**前端：**
- React 18
- Ant Design 5
- Vite
- Recharts (图表)

### 添加新的平台适配器

1. 在 `src/adapters/` 下创建新的适配器文件
2. 继承 `BaseAdapter` 类
3. 实现 `fetchTrendingKeywords()` 方法
4. 在 `src/adapters/index.js` 中注册适配器
5. 在 `src/config/constants.js` 中添加平台常量

## License

MIT
