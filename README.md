# Scientific Explorer

来源版本：a995d0e。此分支为独立发布版，采用合成商品、关系、供应和审核样例。

## 启动

在仓库根目录运行 npm ci，再运行 npm start。Windows 可双击 Launch Scientific Explorer.cmd。Electron 首次启动可能下载运行时。
扩展目录使用 npm run start:variant，或双击 Launch Explorer Variant Catalog.cmd。
输入 DEMO-SKU-012 找到 Lapatinib 公开结构示例。商品页的三维结构可切换 PubChem 构象及 PDB 1XKK 实验复合物。

## 验证

npm test 会启动实际 Electron 窗口，验证目录、三维结构和本分支支持的交互。

## 资料来源

- [PDB 1XKK](https://www.rcsb.org/structure/1XKK) 和 [PubChem CID 208908](https://pubchem.ncbi.nlm.nih.gov/compound/208908) 提供公开结构示例。
- Mol* 和 Saira 的授权文件随各自组件保留。科研页面中的来源链接指向公开数据库或论文。
