const uni = id => 'https://www.uniprot.org/uniprotkb/' + id + '/entry';
const entity = (id, label, type, detail, url, note = '', species = '') =>
  ({id,label,type,detail,url,note,species});
const relation = (from,to,label,source,reference,url='',note='') =>
  ({id:from+'>'+to+':'+label,from,to,label,source,reference,url,note});
const scenes = [
  {
    "id": "alk",
    "title": "ACVRL1 / ALK1",
    "question": "从一支重组蛋白追踪血管生成信号",
    "focus": "acvrl1",
    "theme": "血管生成",
    "module": "BMP 信号",
    "mapTitle": "BMP9 / BMP10 与 ALK1",
    "groups": [
      [
        "细胞外",
        "bmp9",
        "bmp10"
      ],
      [
        "质膜结合",
        "acvrl1"
      ],
      [
        "胞内信号",
        "smad1"
      ]
    ],
    "nodes": [
      {
        "id": "acvrl1",
        "label": "ACVRL1 / ALK1",
        "type": "protein",
        "detail": "P37023",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/P37023/entry"
      },
      {
        "id": "acvrl1-mouse",
        "label": "Acvrl1（鼠）",
        "type": "protein",
        "detail": "Q61288",
        "species": "鼠",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/Q61288/entry"
      },
      {
        "id": "bmp9",
        "label": "BMP9 / GDF2",
        "type": "protein",
        "detail": "Q9UK05",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/Q9UK05/entry"
      },
      {
        "id": "bmp10",
        "label": "BMP10",
        "type": "protein",
        "detail": "Q96OM0",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/Q96OM0/entry"
      },
      {
        "id": "smad1",
        "label": "SMAD1",
        "type": "protein",
        "detail": "Q15797",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/Q15797/entry"
      },
      {
        "id": "vegfr2",
        "label": "VEGFR2 / KDR",
        "type": "protein",
        "detail": "P35968",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/P35968/entry"
      },
      {
        "id": "bmp",
        "label": "BMP 信号",
        "type": "pathway",
        "detail": "R-HSA-201451",
        "species": "",
        "note": "公开科研背景",
        "url": "https://reactome.org/content/detail/R-HSA-201451"
      },
      {
        "id": "vegfa-path",
        "label": "VEGFA–VEGFR2 通路",
        "type": "pathway",
        "detail": "R-HSA-4420097",
        "species": "",
        "note": "公开科研背景",
        "url": "https://reactome.org/content/detail/R-HSA-4420097"
      },
      {
        "id": "angio",
        "label": "血管生成",
        "type": "go",
        "detail": "GO:0001525",
        "species": "",
        "note": "公开科研背景",
        "url": "https://amigo.geneontology.org/amigo/term/GO:0001525"
      },
      {
        "id": "kinase",
        "label": "跨膜受体 Ser/Thr 激酶活性",
        "type": "go",
        "detail": "GO:0004675",
        "species": "",
        "note": "公开科研背景",
        "url": "https://amigo.geneontology.org/amigo/term/GO:0004675"
      },
      {
        "id": "membrane",
        "label": "质膜",
        "type": "go",
        "detail": "GO:0005886",
        "species": "",
        "note": "公开科研背景",
        "url": "https://amigo.geneontology.org/amigo/term/GO:0005886"
      },
      {
        "id": "hht",
        "label": "遗传性出血性毛细血管扩张症",
        "type": "context",
        "detail": "HHT2",
        "species": "",
        "note": "公开科研背景",
        "url": "https://www.ncbi.nlm.nih.gov/books/NBK1351/"
      },
      {
        "id": "endothelial",
        "label": "血管内皮细胞",
        "type": "context",
        "detail": "HPA v24 · RNA",
        "species": "",
        "note": "公开科研背景",
        "url": "https://v24.proteinatlas.org/ENSG00000139567-ACVRL1/single%2Bcell"
      },
      {
        "id": "4fao",
        "label": "ALK1 配体复合物",
        "type": "context",
        "detail": "PDB 4FAO",
        "species": "",
        "note": "公开科研背景",
        "url": "https://www.rcsb.org/structure/4FAO"
      },
      {
        "id": "DEMO-P001",
        "label": "人 ALK1 重组蛋白",
        "type": "product",
        "detail": "重组蛋白",
        "sku": "DEMO-SKU-001",
        "species": "人",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P002",
        "label": "鼠 ALK1 重组蛋白",
        "type": "product",
        "detail": "重组蛋白",
        "sku": "DEMO-SKU-002",
        "species": "鼠",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P003",
        "label": "ALK-1 Protein · 人",
        "type": "product",
        "detail": "重组蛋白",
        "sku": "DEMO-SKU-003",
        "species": "人",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P004",
        "label": "ALK-1 Protein · 鼠",
        "type": "product",
        "detail": "重组蛋白",
        "sku": "DEMO-SKU-004",
        "species": "鼠",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P005",
        "label": "BMP9 重组蛋白",
        "type": "product",
        "detail": "重组蛋白",
        "sku": "DEMO-SKU-005",
        "species": "人",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P006",
        "label": "Axitinib",
        "type": "product",
        "detail": "小分子抑制剂",
        "sku": "DEMO-SKU-006",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P007",
        "label": "Vandetanib",
        "type": "product",
        "detail": "小分子抑制剂",
        "sku": "DEMO-SKU-007",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P008",
        "label": "LDN-212854",
        "type": "product",
        "detail": "小分子抑制剂",
        "sku": "DEMO-SKU-008",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P009",
        "label": "K02288",
        "type": "product",
        "detail": "小分子抑制剂",
        "sku": "DEMO-SKU-009",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P010",
        "label": "ML347",
        "type": "product",
        "detail": "小分子抑制剂",
        "sku": "DEMO-SKU-010",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P011",
        "label": "ALK-1 Antibody",
        "type": "product",
        "detail": "检测抗体",
        "sku": "DEMO-SKU-011",
        "species": "人 / 鼠 / 大鼠",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      }
    ],
    "edges": [
      {
        "id": "DEMO-P008>acvrl1:原始商品关联",
        "from": "DEMO-P008",
        "to": "acvrl1",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-001",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P009>acvrl1:原始商品关联",
        "from": "DEMO-P009",
        "to": "acvrl1",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-002",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P010>acvrl1:原始商品关联",
        "from": "DEMO-P010",
        "to": "acvrl1",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-003",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P001>acvrl1:售卖蛋白构建体",
        "from": "DEMO-P001",
        "to": "acvrl1",
        "label": "售卖蛋白构建体",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-004",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P002>acvrl1-mouse:售卖蛋白构建体",
        "from": "DEMO-P002",
        "to": "acvrl1-mouse",
        "label": "售卖蛋白构建体",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-005",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P003>acvrl1:售卖蛋白构建体",
        "from": "DEMO-P003",
        "to": "acvrl1",
        "label": "售卖蛋白构建体",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-006",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P004>acvrl1-mouse:售卖蛋白构建体",
        "from": "DEMO-P004",
        "to": "acvrl1-mouse",
        "label": "售卖蛋白构建体",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-007",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P011>acvrl1:检测抗体识别",
        "from": "DEMO-P011",
        "to": "acvrl1",
        "label": "检测抗体识别",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-008",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P011>acvrl1-mouse:检测抗体识别",
        "from": "DEMO-P011",
        "to": "acvrl1-mouse",
        "label": "检测抗体识别",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-009",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P005>bmp9:售卖蛋白构建体",
        "from": "DEMO-P005",
        "to": "bmp9",
        "label": "售卖蛋白构建体",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-010",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P005>acvrl1:配体兼容候选",
        "from": "DEMO-P005",
        "to": "acvrl1",
        "label": "配体兼容候选",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-011",
        "url": "",
        "note": ""
      },
      {
        "id": "acvrl1-mouse>acvrl1:跨物种同源",
        "from": "acvrl1-mouse",
        "to": "acvrl1",
        "label": "跨物种同源",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-MMU-8858369",
        "note": ""
      },
      {
        "id": "bmp9>acvrl1:配体结合",
        "from": "bmp9",
        "to": "acvrl1",
        "label": "配体结合",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-8858369",
        "note": ""
      },
      {
        "id": "bmp10>acvrl1:配体结合",
        "from": "bmp10",
        "to": "acvrl1",
        "label": "配体结合",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-8858369",
        "note": ""
      },
      {
        "id": "acvrl1>bmp:参与通路",
        "from": "acvrl1",
        "to": "bmp",
        "label": "参与通路",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-8858369",
        "note": ""
      },
      {
        "id": "bmp>smad1:通路参与",
        "from": "bmp",
        "to": "smad1",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-8858369",
        "note": ""
      },
      {
        "id": "acvrl1>angio:GO 功能注释",
        "from": "acvrl1",
        "to": "angio",
        "label": "GO 功能注释",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://research.bioinformatics.udel.edu/pro/entry/PR%3AP37023/",
        "note": ""
      },
      {
        "id": "acvrl1>kinase:GO 功能注释",
        "from": "acvrl1",
        "to": "kinase",
        "label": "GO 功能注释",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://research.bioinformatics.udel.edu/pro/entry/PR%3AP37023/",
        "note": ""
      },
      {
        "id": "vegfr2>angio:GO 功能注释",
        "from": "vegfr2",
        "to": "angio",
        "label": "GO 功能注释",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://www.uniprot.org/uniprotkb/P35968/entry",
        "note": ""
      },
      {
        "id": "bmp9>angio:GO 功能注释",
        "from": "bmp9",
        "to": "angio",
        "label": "GO 功能注释",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://www.uniprot.org/uniprotkb/Q9UK05/entry",
        "note": ""
      },
      {
        "id": "bmp9>bmp:通路参与",
        "from": "bmp9",
        "to": "bmp",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-8858369",
        "note": ""
      },
      {
        "id": "vegfr2>vegfa-path:通路参与",
        "from": "vegfr2",
        "to": "vegfa-path",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-4420097",
        "note": ""
      },
      {
        "id": "DEMO-P006>vegfr2:原始商品关联",
        "from": "DEMO-P006",
        "to": "vegfr2",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-012",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P007>vegfr2:原始商品关联",
        "from": "DEMO-P007",
        "to": "vegfr2",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-013",
        "url": "",
        "note": ""
      },
      {
        "id": "acvrl1>membrane:质膜定位",
        "from": "acvrl1",
        "to": "membrane",
        "label": "质膜定位",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-8858382",
        "note": ""
      },
      {
        "id": "acvrl1>hht:疾病证据",
        "from": "acvrl1",
        "to": "hht",
        "label": "疾病证据",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://www.ncbi.nlm.nih.gov/books/NBK1351/",
        "note": ""
      },
      {
        "id": "acvrl1>endothelial:表达背景",
        "from": "acvrl1",
        "to": "endothelial",
        "label": "表达背景",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://v24.proteinatlas.org/ENSG00000139567-ACVRL1/single%2Bcell",
        "note": ""
      },
      {
        "id": "acvrl1>4fao:实验结构",
        "from": "acvrl1",
        "to": "4fao",
        "label": "实验结构",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://www.rcsb.org/structure/4FAO",
        "note": ""
      }
    ]
  },
  {
    "id": "egfr",
    "title": "EGFR / ERBB2",
    "question": "同一靶点有哪些机制不同的工具？",
    "focus": "egfr",
    "theme": "生长因子信号",
    "module": "ERBB 受体家族",
    "mapTitle": "SHC1 在两条 ERBB 分支中的参与",
    "groups": [
      [
        "受体分支",
        "egfr",
        "erbb2"
      ],
      [
        "募集 / 复合体",
        "shc1",
        "grb2",
        "sos1"
      ]
    ],
    "nodes": [
      {
        "id": "egfr",
        "label": "EGFR",
        "type": "protein",
        "detail": "P00533",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/P00533/entry"
      },
      {
        "id": "erbb2",
        "label": "ERBB2 / HER2",
        "type": "protein",
        "detail": "P04626",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/P04626/entry"
      },
      {
        "id": "ptr-egfr",
        "label": "PTR · EGFR",
        "type": "context",
        "detail": "DEMO-R003",
        "species": "",
        "note": "合成身份示例",
        "url": ""
      },
      {
        "id": "ptr-combined",
        "label": "PTR · EGFR/ErbB2",
        "type": "context",
        "detail": "DEMO-R005",
        "species": "",
        "note": "合成身份示例",
        "url": ""
      },
      {
        "id": "shc1",
        "label": "SHC1",
        "type": "protein",
        "detail": "P29353",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/P29353/entry"
      },
      {
        "id": "grb2",
        "label": "GRB2",
        "type": "protein",
        "detail": "P62993",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/P62993/entry"
      },
      {
        "id": "sos1",
        "label": "SOS1",
        "type": "protein",
        "detail": "Q07889",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/Q07889/entry"
      },
      {
        "id": "erbb4",
        "label": "ERBB4",
        "type": "protein",
        "detail": "Q15303",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/Q15303/entry"
      },
      {
        "id": "erbb23",
        "label": "ERBB2/ERBB3",
        "type": "complex",
        "detail": "split TEV · Fig. 5",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6675780/"
      },
      {
        "id": "egfr-path",
        "label": "EGFR–SHC1",
        "type": "pathway",
        "detail": "R-HSA-180336",
        "species": "",
        "note": "公开科研背景",
        "url": "https://reactome.org/content/detail/R-HSA-180336"
      },
      {
        "id": "erbb-path",
        "label": "ERBB2–SHC1",
        "type": "pathway",
        "detail": "R-HSA-1250196",
        "species": "",
        "note": "公开科研背景",
        "url": "https://reactome.org/content/detail/R-HSA-1250196"
      },
      {
        "id": "membrane",
        "label": "质膜",
        "type": "go",
        "detail": "GO:0005886",
        "species": "",
        "note": "公开科研背景",
        "url": "https://amigo.geneontology.org/amigo/term/GO:0005886"
      },
      {
        "id": "DEMO-P012",
        "label": "Lapatinib",
        "type": "product",
        "detail": "小分子抑制剂",
        "sku": "DEMO-SKU-012",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P013",
        "label": "Lapatinib ditosylate",
        "type": "product",
        "detail": "小分子盐型",
        "sku": "DEMO-SKU-013",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P014",
        "label": "Erlotinib",
        "type": "product",
        "detail": "小分子抑制剂",
        "sku": "DEMO-SKU-014",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P015",
        "label": "Gefitinib",
        "type": "product",
        "detail": "小分子抑制剂",
        "sku": "DEMO-SKU-015",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P016",
        "label": "Cetuximab",
        "type": "product",
        "detail": "中和抗体",
        "sku": "DEMO-SKU-016",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      }
    ],
    "edges": [
      {
        "id": "DEMO-P012>egfr:原始商品关联",
        "from": "DEMO-P012",
        "to": "egfr",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-014",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P013>egfr:原始商品关联",
        "from": "DEMO-P013",
        "to": "egfr",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-015",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P014>egfr:原始商品关联",
        "from": "DEMO-P014",
        "to": "egfr",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-016",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P015>egfr:原始商品关联",
        "from": "DEMO-P015",
        "to": "egfr",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-017",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P016>egfr:原始商品关联",
        "from": "DEMO-P016",
        "to": "egfr",
        "label": "原始商品关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-018",
        "url": "",
        "note": ""
      },
      {
        "id": "ptr-egfr>egfr:Confirmed Binding Anchor",
        "from": "ptr-egfr",
        "to": "egfr",
        "label": "Confirmed Binding Anchor",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-019",
        "url": "",
        "note": ""
      },
      {
        "id": "ptr-combined>egfr:Semantic Binding Anchor",
        "from": "ptr-combined",
        "to": "egfr",
        "label": "Semantic Binding Anchor",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-020",
        "url": "",
        "note": "合成待审核关系，用于演示审查状态。"
      },
      {
        "id": "ptr-combined>erbb2:Semantic Binding Anchor",
        "from": "ptr-combined",
        "to": "erbb2",
        "label": "Semantic Binding Anchor",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-021",
        "url": "",
        "note": "合成待审核关系，用于演示审查状态。"
      },
      {
        "id": "DEMO-P012>erbb23:活性测定",
        "from": "DEMO-P012",
        "to": "erbb23",
        "label": "活性测定",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6675780/",
        "note": "72 nM（IC₅₀），测定对象为 ERBB2/ERBB3。"
      },
      {
        "id": "DEMO-P012>egfr:活性测定",
        "from": "DEMO-P012",
        "to": "egfr",
        "label": "活性测定",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6675780/",
        "note": "305 nM（IC₅₀），SH2(GRB2) 招募报告。"
      },
      {
        "id": "DEMO-P012>erbb4:活性测定",
        "from": "DEMO-P012",
        "to": "erbb4",
        "label": "活性测定",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6675780/",
        "note": "166 nM（IC₅₀），SH2(GRB2) 招募报告。"
      },
      {
        "id": "erbb23>erbb2:测定组合成员",
        "from": "erbb23",
        "to": "erbb2",
        "label": "测定组合成员",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6675780/",
        "note": ""
      },
      {
        "id": "DEMO-P016>egfr:中和抗体靶点",
        "from": "DEMO-P016",
        "to": "egfr",
        "label": "中和抗体靶点",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-022",
        "url": "",
        "note": ""
      },
      {
        "id": "egfr>egfr-path:参与通路",
        "from": "egfr",
        "to": "egfr-path",
        "label": "参与通路",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-180336",
        "note": ""
      },
      {
        "id": "erbb2>erbb-path:参与通路",
        "from": "erbb2",
        "to": "erbb-path",
        "label": "参与通路",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-1250196",
        "note": ""
      },
      {
        "id": "egfr-path>shc1:通路参与",
        "from": "egfr-path",
        "to": "shc1",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-180336",
        "note": ""
      },
      {
        "id": "erbb-path>shc1:通路参与",
        "from": "erbb-path",
        "to": "shc1",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-1250196",
        "note": ""
      },
      {
        "id": "egfr-path>grb2:通路参与",
        "from": "egfr-path",
        "to": "grb2",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-180336",
        "note": ""
      },
      {
        "id": "erbb-path>grb2:通路参与",
        "from": "erbb-path",
        "to": "grb2",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-1250196",
        "note": ""
      },
      {
        "id": "egfr-path>sos1:通路参与",
        "from": "egfr-path",
        "to": "sos1",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-180336",
        "note": ""
      },
      {
        "id": "erbb-path>sos1:通路参与",
        "from": "erbb-path",
        "to": "sos1",
        "label": "通路参与",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-1250196",
        "note": ""
      },
      {
        "id": "egfr>erbb2:可形成异源二聚体",
        "from": "egfr",
        "to": "erbb2",
        "label": "可形成异源二聚体",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://reactome.org/content/detail/R-HSA-1227986",
        "note": ""
      },
      {
        "id": "egfr>membrane:定位注释",
        "from": "egfr",
        "to": "membrane",
        "label": "定位注释",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://www.uniprot.org/uniprotkb/P00533/entry",
        "note": ""
      }
    ]
  },
  {
    "id": "integrin",
    "title": "Integrin α4β1",
    "question": "从家族条目追到复合物与两个亚基",
    "focus": "a4b1",
    "theme": "细胞黏附",
    "module": "Integrin 家族",
    "mapTitle": "α4β1 受体组成",
    "groups": [
      [
        "受体家族",
        "integrin"
      ],
      [
        "复合物",
        "a4b1"
      ],
      [
        "亚基",
        "itga4",
        "itgb1"
      ]
    ],
    "nodes": [
      {
        "id": "integrin",
        "label": "Integrin 家族",
        "type": "family",
        "detail": "DEMO-R006",
        "species": "",
        "note": "合成身份示例",
        "url": ""
      },
      {
        "id": "a4b1",
        "label": "Integrin α4β1",
        "type": "complex",
        "detail": "VLA-4 / ITGA4:ITGB1",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC3820868/"
      },
      {
        "id": "itga4",
        "label": "ITGA4 / CD49d",
        "type": "protein",
        "detail": "P13612",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/P13612/entry"
      },
      {
        "id": "itgb1",
        "label": "ITGB1 / CD29",
        "type": "protein",
        "detail": "P05556",
        "species": "人",
        "note": "公开科研背景",
        "url": "https://www.uniprot.org/uniprotkb/P05556/entry"
      },
      {
        "id": "DEMO-P017",
        "label": "α4β1 重组复合物",
        "type": "product",
        "detail": "重组蛋白复合物",
        "sku": "DEMO-SKU-017",
        "species": "人",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P018",
        "label": "Lifitegrast",
        "type": "product",
        "detail": "小分子拮抗剂",
        "sku": "DEMO-SKU-018",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P019",
        "label": "Natalizumab",
        "type": "product",
        "detail": "抗体",
        "sku": "DEMO-SKU-019",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      },
      {
        "id": "DEMO-P020",
        "label": "Anti-ITGB1 (AIIB2)",
        "type": "product",
        "detail": "抗体",
        "sku": "DEMO-SKU-020",
        "species": "",
        "note": "合成目录示例，供应和商品关联仅用于演示。",
        "url": "",
        "reference": "合成目录"
      }
    ],
    "edges": [
      {
        "id": "integrin>a4b1:家族成员",
        "from": "integrin",
        "to": "a4b1",
        "label": "家族成员",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC3820868/",
        "note": ""
      },
      {
        "id": "a4b1>itga4:组成亚基",
        "from": "a4b1",
        "to": "itga4",
        "label": "组成亚基",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://www.uniprot.org/uniprotkb/P13612/entry",
        "note": ""
      },
      {
        "id": "a4b1>itgb1:组成亚基",
        "from": "a4b1",
        "to": "itgb1",
        "label": "组成亚基",
        "source": "外部",
        "reference": "公开科研资料",
        "url": "https://www.uniprot.org/uniprotkb/P05556/entry",
        "note": ""
      },
      {
        "id": "DEMO-P017>a4b1:售卖复合物构建体",
        "from": "DEMO-P017",
        "to": "a4b1",
        "label": "售卖复合物构建体",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-023",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P018>integrin:原始家族关联",
        "from": "DEMO-P018",
        "to": "integrin",
        "label": "原始家族关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-024",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P019>integrin:原始家族关联",
        "from": "DEMO-P019",
        "to": "integrin",
        "label": "原始家族关联",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-025",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P019>itga4:抗体识别",
        "from": "DEMO-P019",
        "to": "itga4",
        "label": "抗体识别",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-026",
        "url": "",
        "note": ""
      },
      {
        "id": "DEMO-P020>itgb1:抗体靶点",
        "from": "DEMO-P020",
        "to": "itgb1",
        "label": "抗体靶点",
        "source": "项目",
        "reference": "合成样例 · DEMO-REL-027",
        "url": "",
        "note": ""
      }
    ]
  }
];
