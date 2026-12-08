# 武器大师 · 锻造工坊

## 本地开发

使用 Node.js 24。首次检出运行 `npm ci`，之后用 `npm run dev` 启动工坊。`npm test` 检查锻造规则与存档兼容性，`npm run build` 检查 TypeScript 并生成可托管的 `dist/`。

## 更新私人版

在本工程修改和测试，使用 Sites 将新版本发布到 `.openai/hosting.json` 记录的现有站点，沿用仅所有者可访问的权限和原网址。Sites 的版本记录对应 Git 提交。游戏规则位于 `src/forge.ts`，兵器配置位于 `src/catalog.ts`，存档读取、校验与旧版升级位于 `src/save.ts`。

私人发布使用 `npm run build:private -- .backups/weapon-master-2026-12-08-r2653.json`，随后将生成的 `build/` 随 Sites 版本归档。普通预览使用 `dist/`。备份 JSON 单独保存在本机的 `.backups/` 中。私人版会在浏览器首次打开时从备份初始化，之后优先读取该浏览器的进度。

## 存档兼容

进度保存在玩家当前浏览器的网站存储中。沿用原网址和存储键 `weapon-master.forge.v1` 可以在更新后继续游戏。调整存档结构时，为历史版本保留读取与升级逻辑，并在 `tests/save.test.ts` 中验证旧备份仍能载入。

换网址或设备前，在原游戏的「存档」中导出 JSON 文件。在新游戏的「存档」中选择该文件，核对进度后确认导入。
