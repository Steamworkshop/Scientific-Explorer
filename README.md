# Scientific Explorer · 3D implementation

Scientific Explorer 是面向科研选品和证据复核的 Electron 工作台。本分支保留三维结构的早期实现，可从目录中的 Lapatinib 商品进入结构面板，比较游离构象与实验复合物中的结合位姿。

![本分支实际运行界面中的 EGFR 激酶结构域和 FMM 配体](docs/screenshots/structure-3d-branch.png)

## 运行示例

需要 Node.js 和 npm。在仓库根目录执行以下命令，或在安装依赖后双击 `Launch Scientific Explorer.cmd`。首次启动可能下载 Electron。

```bash
npm ci
npm start
```

1. 打开「试点目录」，搜索 `DEMO-SKU-012`，点击 Lapatinib。
2. 在「三维结构」点击「独立小分子构象」，旋转查看游离体。切换「EGFR 实验复合物」查看实验结构。
3. 选择「高斯表面」并点击「定位配体 FMM」，查看配体相对 EGFR 激酶结构域的位置。面板提供原结构记录链接。

`npm test` 会实际启动 Electron，验证目录搜索、研究引导、两种 3D 模型、表面切换和配体定位。

## 版本和数据

本分支源于 `c3aad45`，提供 21 个合成商品，包括模拟 SKU、价格、库存和关系。截图来自本分支。新版 [`main`](https://github.com/Steamworkshop/Scientific-Explorer/tree/main) 另有 Reactome、序列映射和独立扩展目录。

模型来自 [PubChem CID 208908](https://pubchem.ncbi.nlm.nih.gov/compound/208908) 和 [RCSB PDB 1XKK](https://www.rcsb.org/structure/1XKK)。Mol* 许可随组件提供。
