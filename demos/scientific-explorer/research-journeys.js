const researchProfiles = {
  "pharmacology": "药理研究",
  "signaling": "信号通路研究",
  "omics": "生信与组学研究",
  "translational": "转化研究",
  "immunology": "免疫研究",
  "chemistry": "药物化学研究",
  "protein": "蛋白与抗体研究",
  "cell": "细胞生物学研究",
  "experiment": "实验设计"
};

const researchModes = {
  "target": "从靶点出发",
  "pathway": "从通路出发",
  "compound": "从化合物出发",
  "receptor": "从受体家族出发",
  "gene": "从基因清单出发",
  "function": "从生物功能出发",
  "protein": "从蛋白与物种出发",
  "experiment": "从实验目标出发"
};

const researchJourneys = [
  {
    id:"egfr-tools", profiles:["pharmacology","translational"], mode:"target",
    question:"研究 EGFR 时，能找到哪些抗体和小分子？",
    context:"同一受体可以关联机制不同的商品。商品边保留其审核状态，独立测定单独展示。",
    productCheck:"在「商品资料」核对 DEMO-SKU-016，在「关联受体 / 靶点」展开 EGFR 记录。",
    path:["r:DEMO-R003","p:DEMO-P016"]
  },
  {
    id:"bmp-pathway", profiles:["signaling","cell"], mode:"pathway",
    question:"沿 BMP 信号，配体侧和受体侧有哪些研究工具？",
    context:"通路参与者提供不同关注节点，候选商品各自保留关联粒度。",
    productCheck:"核对 BMP9 / GDF2 与商品的构建体字段，回看通路参与者的公开依据。",
    path:["w:R-HSA-201451","r:bmp9","p:DEMO-P005"]
  },
  {
    id:"gene-panel", profiles:["omics","signaling"], mode:"gene",
    question:"SHC1、GRB2、SOS1 出现在候选清单里，能从哪些分支找验证工具？",
    context:"使用预设基因清单查看已收录的共同通路。通路工具属于相应受体分支，不能直接作为三个适配蛋白的试剂。",
    productCheck:"在「关联受体 / 靶点」核对 AV-412 的 HER2 关联和证据，确认商品属于所选受体分支。",
    path:["r:shc1","w:R-HSA-1250196","r:DEMO-R004","p:DEMO-P021"]
  },
  {
    id:"integrin-adhesion", profiles:["immunology","protein"], mode:"receptor",
    question:"研究细胞黏附时，需要完整 α4β1 复合物还是单个亚基抗体？",
    context:"Integrin 家族、α4β1 复合物与 ITGA4、ITGB1 亚基分别保存。家族关联不会推断成每个亚基的结合。",
    productCheck:"在 AIIB2 商品页核对 SKU，在「关联受体 / 靶点」展开 ITGB1 亚基记录。",
    path:["r:DEMO-R006","r:a4b1","r:itgb1","p:DEMO-P020"]
  },
  {
    id:"compound-comparison", profiles:["chemistry","pharmacology"], mode:"compound",
    question:"已有 Lapatinib，如何找共享靶点的其他小分子？",
    context:"从 Lapatinib 的索引关联进入 EGFR，同靶点候选可核对化学结构、SKU 和关联。盐型单独保留。",
    productCheck:"在「商品资料」和「化学结构」核对 Erlotinib，再展开 EGFR 关系辨认共享靶点的依据。",
    path:["p:DEMO-P012","r:DEMO-R003","p:DEMO-P014"]
  },
  {
    id:"alk1-species", profiles:["protein","experiment"], mode:"protein",
    question:"如何用 P37023 找到可核对的人源和鼠源 ALK1 构建体？",
    context:"人鼠蛋白保留独立身份，鼠源结果沿明确的同源边发现。物种筛选用原商品字段。",
    productCheck:"在「商品资料」及「技术资料」核对鼠源蛋白、Fc 构建体和供应商来源。",
    path:["r:DEMO-R001","r:acvrl1-mouse","p:DEMO-P002"]
  },
  {
    id:"angiogenesis-tools", profiles:["cell","translational","pharmacology"], mode:"function",
    question:"只知道研究血管生成，能找到哪些不同靶点的商品？",
    context:"用带证据代码的 GO 注释查找对象。共同功能提供入口，商品到各自对象的关系单独查看。",
    productCheck:"在 Vandetanib 的「关联受体 / 靶点」查看 VEGFR2 / KDR 依据，对照 Axitinib 的独立商品编号。",
    path:["w:GO:0001525","r:DEMO-R007","p:DEMO-P006","p:DEMO-P007"]
  },
  {
    id:"validation-set", profiles:["experiment","translational","protein"], mode:"experiment",
    question:"围绕 BMP9–ALK1，哪些商品适合列入后续验证清单？",
    context:"按配体、受体构建体和检测工具组织候选。商品的具体应用和相容性需独立查证。",
    productCheck:"在 ALK-1 抗体的「技术资料」和供应商记录核对物种与应用范围。",
    path:["p:DEMO-P005","r:DEMO-R001","p:DEMO-P011"]
  }
];
