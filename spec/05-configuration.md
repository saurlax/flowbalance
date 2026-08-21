# 配置与运行规格

## 1. 环境变量

根目录的 `.env.example` 定义以下变量：

| 变量 | 必需 | 示例 | 说明 |
| --- | --- | --- | --- |
| `OPENAI_COMPAT_BASE_URL` | 是 | `https://api.openai.com/v1` | OpenAI-compatible API 根地址；供应商要求时必须包含 `/v1` |
| `OPENAI_COMPAT_API_KEY` | 是 | `your_api_key_here` | 服务端访问密钥 |
| `OPENAI_COMPAT_MODEL` | 是 | `gpt-4.1-mini` | 兼容端点公开的 Chat 模型 ID |

本地配置方式：

```bash
cp .env.example .env.local
```

随后替换占位值并启动应用。

## 2. 安全要求

- 以上变量不得使用 `NEXT_PUBLIC_` 前缀。
- 真实 `.env` 和 `.env.local` 文件不得提交到版本库。
- API Key 只能在服务端 Route Handler 中读取。
- 日志和错误消息不得输出 API Key。
- `.env.example` 只能包含无效占位密钥。

## 3. 本地运行

```bash
npm install
npm run dev
```

默认访问地址为 `http://localhost:3000`。

## 4. 验证命令

```bash
npm run lint
npm test
npm run build
```

如 Next.js Turbopack 在受限环境中无法创建 PostCSS 子进程，可用以下命令验证 webpack 构建：

```bash
npm run build -- --webpack
```

