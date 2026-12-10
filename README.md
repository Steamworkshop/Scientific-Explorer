# Scientific Explorer

面向科研选品和证据复核的 Electron 工作台。从商品或靶点出发，沿通路、序列和结构查证关联，再回到候选商品比较或导出记录。

![Scientific Explorer 的连接矩阵与模拟审核证据](docs/screenshots/matrix.png)

## 运行示例

需要 Node.js 和 npm。在仓库根目录执行以下命令。Windows 也可以用 `Launch Scientific Explorer.cmd` 启动。首次启动可能下载 Electron。

```bash
npm ci
npm start
```

默认演示有 21 个合成商品。运行 `npm run start:variant` 或双击 `Launch Explorer Variant Catalog.cmd` 可进入独立的 85 商品扩展演示，其数据和应用设置与默认演示隔离。

| 想查什么 | 操作 |
| --- | --- |
| 商品关联及出处 | 在扩展目录搜索 `DEMO-VARIANT-001`，打开商品，展开关联证据查看精确样例 SKU 和模拟审核状态。 |
| 当前筛选下有哪些已收录关系 | 打开「连接矩阵」，筛选 `DEMO-VARIANT-001`，点格子查看证据，或点「导出 CSV」下载所有匹配页的已收录关系。斜线格表示状态未知。 |
| 人源 EGFR 在通路中的角色 | 打开「Reactome」，选 `Signaling by EGFR` 并点击反应，查看参与者角色、来源和关联靶点。 |
| EGFR 序列哪些位置在实验结构中可见 | 打开「蛋白序列」，选择残基区间并查看 1XKK A 链覆盖。 |
| Lapatinib 游离构象和实验结合位姿 | 在试点目录搜索 `DEMO-SKU-012`。在商品的「三维结构」切换独立构象和 EGFR 实验复合物，可显示表面并定位 FMM。 |

## 实际界面

### 通路反应与靶点上下文

![Reactome 中的 EGFR 通路反应、参与者及项目映射](docs/screenshots/reactome.png)

### 序列和结构覆盖

![EGFR 参考序列、拓扑、激酶结构域和 1XKK A 链覆盖](docs/screenshots/sequence.png)

### 实验复合物里的配体位置

![Mol* 展示 1XKK 实验复合物的高斯表面及 FMM 配体位置](docs/screenshots/structure.png)

## 版本和数据

`main` 源于 `a995d0e`。较早的 [`3d-implementation`](https://github.com/Steamworkshop/Scientific-Explorer/tree/3d-implementation) 源于 `c3aad45`，保留搜索、图谱、研究引导及三维结构的早期实现。两条分支使用脱敏的独立发布历史。

截图来自本仓库的实际 Electron 界面。SKU、价格、库存和审核证据均为合成样例。研究轨迹围绕少量公开范例，其中靶点序列、PDB 构建体覆盖和商品证据在界面上各有来源。运行 `npm test` 可复验两种目录、科研视图和实际 CSV 下载。

公开科研资源来自 [RCSB PDB 1XKK](https://www.rcsb.org/structure/1XKK)、[PubChem CID 208908](https://pubchem.ncbi.nlm.nih.gov/compound/208908)、[UniProt P00533](https://www.uniprot.org/uniprotkb/P00533/entry) 和 [Reactome EGFR signalling](https://reactome.org/content/detail/R-HSA-177929)。Mol* 和 Saira 的许可随组件提供。
