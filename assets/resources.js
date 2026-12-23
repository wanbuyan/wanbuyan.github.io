/* 资料静态目录。path 相对于“资料”文件夹，支持子文件夹。
 * 水浒图片共用 artworks.js 的目录，首页与资料仓库保持同步。
 * 示例（仅说明格式，不会显示在页面中）：
 * { name: "学习笔记.pdf", path: "学习笔记.pdf", size: 102400, description: "课程笔记" }
 * size 单位为字节，可以省略；type 可选 document、code、image、other，默认按后缀分类。
 */
window.BLOG_RESOURCES = [
  {
    "name": "Web基础学习笔记.docx",
    "path": "Web基础学习笔记.docx",
    "type": "document",
    "size": 15453771,
    "description": "Web 基础学习笔记（Word 文档）"
  },
{
  "name": "w1r3s靶场————万不言.docx",
  "path": "w1r3s靶场————万不言.docx",
  "type": "document",
  "size": 7078509,
  "description": "W1R3S 靶场完整图文流程，包含 Cuppa CMS 文件包含、John口令恢复、SSH及sudo提权，15张配图，与博客帖子同步。"
},
  {
    "name": "me and my girlfriend靶场————万不言.docx",
    "path": "me and my girlfriend靶场————万不言.docx",
    "type": "document",
    "size": 3458150,
    "description": "Me and My Girlfriend 靶场实验记录，包含来源地址限制、越权访问、SSH 登录、隐藏文件及PHP提权，附10张原始截图。对应帖子可在“帖子”栏目阅读。"
  },
{
  "name": "ctf.show-web应用安全和防护Base编码嵌套 ————万不言.txt",
  "path": "ctf.show-web应用安全和防护Base编码嵌套 ————万不言.txt",
  "type": "document",
  "size": 2761,
  "description": "CTFshow Base64 多层嵌套解码文字笔记，含校验代码与逐层还原过程；对应帖子内附视频讲解。"
},
{
  "name": "CTFshow-Base64-讲解.mp4",
  "path": "CTFshow-Base64-讲解.mp4",
  "type": "other",
  "size": 17810382,
  "description": "CTFshow Base64 多层嵌套解码补充讲解视频，可在对应帖子内播放或单独打开。"
},
  {
    "name": "Joker靶场————万不言.docx",
    "path": "Joker靶场————万不言.docx",
    "type": "document",
    "size": 3162469,
    "description": "Joker 靶场实验记录，包含目录扫描、HTTP认证、Joomla 后台、交互式 Shell 与 LXD 提权，附21张原始截图。对应帖子可在“帖子”栏目阅读。"
  },
  {
    "name": "DC7————万不言.docx",
    "path": "DC7————万不言.docx",
    "type": "document",
    "size": 4219690,
    "description": "DC-7 靶场实验记录，包含作者信息检索、SSH 登录、Drush 与 Drupal PHP 模块、定时任务提权，附15张原始截图。对应帖子可在“帖子”栏目阅读。"
  },
  {
    "name": "DC-6————万不言.docx",
    "path": "DC-6————万不言.docx",
    "type": "document",
    "size": 8496579,
    "description": "DC-6 靶场实验记录，包含 WordPress 账号枚举与口令获取、Activity Monitor 命令执行、交互式 Shell、sudo 与 Nmap 提权，附21张原始截图。对应帖子可在“帖子”栏目阅读。"
  },
  {
    "name": "靶场与常见口令字典——万不言.zip",
    "path": "密码字典/靶场与常见口令字典——万不言.zip",
    "type": "other",
    "size": 417765,
    "description": "常用精简版，99,000 条去重候选，优先公开靶场口令、常见服务默认口令及中英文高频常用口令。ZIP 内含 UTF-8 文本、来源与授权。不保证覆盖所有靶场。"
  },
  {
    name: "DC5——万不言  文件包含  脚本提权.docx",
    path: "DC5——万不言  文件包含  脚本提权.docx",
    type: "document",
    size: 2171803,
    description: "DC-5 靶场实验记录，包含文件包含、错误日志利用、交互式 Shell 与脚本提权，附原始截图。对应帖子可在“帖子”栏目阅读。"
  },
  {
    name: "DC4——万不言.docx",
    path: "DC4——万不言.docx",
    type: "document",
    size: 1259841,
    description: "DC-4 靶场实验记录，包含端口扫描、后台登录、命令执行与交互式 Shell，附原始截图。对应帖子可在“帖子”栏目阅读。"
  },
  {
    name: "DC-3全流程——万不言.docx",
    path: "DC-3全流程——万不言.docx",
    type: "document",
    size: 9453018,
    description: "DC-3 靶场全流程，包含 Joomla 扫描、SQL 注入、账号获取、终端连接与本地提权。对应帖子可在“帖子”栏目阅读。"
  },
  {
    name: "DC-2流程——万不言.docx",
    path: "DC-2流程——万不言.docx",
    type: "document",
    size: 3858572,
    description: "DC-2 靶场流程文档，包含端口扫描、WordPress 账号获取、SSH 登录与 Git 提权。对应帖子可在“帖子”栏目阅读。"
  },
  ...(window.BLOG_ARTWORKS || []).map(artwork => ({
    name: artwork.fileName,
    path: artwork.path,
    type: "image",
    size: artwork.size,
    description: artwork.description
  }))
  // 其他资料可添加在此数组中，条目之间用逗号分隔。
];
