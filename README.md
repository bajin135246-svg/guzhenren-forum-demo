# 蛊真人同道会（Demo）

一个基于 **Node.js + Express + EJS + sql.js(SQLite)** 的论坛 Demo，已完成常见社区基础能力，适合作为个人 GitHub 展示项目。

## 功能概览

- 用户系统：开窍（注册）、入世（登录）、退隐（登出）
- 个人页：个人信息展示、签名（bio）编辑
- 头像上传：支持图片上传并更新头像（`png/jpg/jpeg/webp/gif`）
- 板块系统：多板块浏览、帖子列表、分页
- 帖子系统：发帖、回帖、编辑、浏览/回复统计
- 站内检索：按帖名/内容搜索
- 管理后台：用户角色管理、板块管理、帖子置顶/锁定/删除
- 主题风格：已统一为《蛊真人》语气与暗金古风视觉

## 技术栈

- 后端：`Node.js`、`Express`
- 模板：`EJS`
- 数据库：`sql.js`（SQLite in JS）
- 会话：`express-session`
- 密码加密：`bcryptjs`
- 文件上传：`multer`

## 快速开始

### 1) 安装依赖

```bash
npm install
```

### 2) 初始化数据库

```bash
npm run init-db
```

初始化后会创建 `forum.db`，并写入默认管理员：

- 用户名：`admin`
- 密码：`admin123`

> 建议：发布到公开环境前请立即修改或移除默认管理员账号。

### 3) 启动项目

```bash
npm start
```

浏览器访问：`http://localhost:3000`

## 头像上传说明

- 上传入口：`/profile/edit`
- 表单支持头像与签名同时更新
- 文件大小上限：`10MB`
- 存储目录：`public/uploads/avatars`

## 主要路由

- `/forum`：首页（板块总览）
- `/forum/:slug`：板块帖子列表
- `/forum/:slug/thread/new`：发帖页（需登录）
- `/thread/:id`：帖子详情页
- `/thread/:id/edit`：编辑帖子（作者/管理员）
- `/search`：站内检索
- `/search/web`：五域外探（站外检索页）
- `/profile` / `/profile/edit`：个人页与编辑页
- `/admin`：管理后台（管理员）

## 项目结构

```text
.
├─ server.js
├─ db.js
├─ forum.db
├─ package.json
├─ scripts/
│  └─ init-db.js
├─ routes/
│  ├─ auth.js
│  ├─ forum.js
│  ├─ thread.js
│  ├─ user.js
│  └─ admin.js
├─ middleware/
│  └─ auth.js
├─ views/
│  ├─ partials/
│  ├─ forum/
│  ├─ thread/
│  ├─ user/
│  ├─ admin/
│  └─ ...
└─ public/
   ├─ css/style.css
   ├─ js/main.js
   ├─ images/
   └─ uploads/avatars/
```

## 发布到 GitHub 前建议

- 将 `forum.db` 设为开发数据，必要时加入 `.gitignore`
- 清理测试账号、测试帖子与本地上传头像
- 可附上 2~4 张截图（首页 / 帖子页 / 个人页 / 管理后台）
- 在仓库 About 中补充关键词：`express` `ejs` `sqlite` `forum` `demo`

## 🗺️ Roadmap

- Planned: Email-based password reset

## License

MIT
