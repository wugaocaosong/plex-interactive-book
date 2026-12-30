# 谱联宇宙本地联调

在星轨书库工程根目录双击「启动谱联宇宙.cmd」，用浏览器访问 http://127.0.0.1:5194/ 。请保留服务窗口，关闭时在窗口按 Ctrl+C。重复启动会检查已有实例。使用本机已安装的 Node 24 与 Python，依赖 PLEX、LINK 的后端环境以及各站点的本地前端构建。修改星图源码后用项目的 .venv 和 npm run build 重建。独立的静态预览没有 PID 服务。

## 登录与关联

- 入口页与星轨书库使用 5194，PLEX 使用 5195，LINK 使用 5196，万象志使用 5197。全部绑定 127.0.0.1。万象志的原生扩展预览另用 42340 到 42345。
- 访客可直接进书库或本机 PLEX。访客的 LINK 与万象志入口仍通往公开网站。联调身份时先在右上角登录 PID。
- 以首次启动时复制的本机 PLEX 账号登录，也可创建新的本地学生账号。PID 是稳定标识，登录时用用户名与密码。书库沿用 PLEX 身份。
- 在右上角点自己的名字，对 LINK、万象志分别选择「关联原账号」或「新建学习档案」。原账号要用对应站点本地副本中的用户名、密码验证。同名不会自动关联，不跨站覆盖角色。新建的学习档案独立于原账号，每个 PID 对应每站一个账号，目前未提供自助换绑。
- 在星图右上角选择「退出 PID」统一退出。已经打开的页面在重新获得焦点或定期检查时返回星图。若客户端只清理自己的存储，请仍从星图退出 PID。
- 在本机使用 %LOCALAPPDATA%\PulianUniverse\LocalPID 保存 SQLite 副本和关联记录。会话只在进程中有效，服务重启后需要重新登录。本机副本不与后续原库改动或线上数据同步。请勿将该目录放入仓库或上传。
- 本地联调仅用于可信开发机。请勿对外转发端口。服务端代管应用会话并按站点发放临时凭据。没有配置线上跨域登录、生产密钥、数据库迁移或外部 AI 服务。万象志额外的独立实验预览没有单独接入 PID。

## 路径与检查

在被 Git 忽略的 output/pid-local/roots.json 中填写本机路径，例如 `{"plex":"D:/projects/plex","link":"D:/projects/link","omnia":"D:/projects/omnia"}`，或设置前三个环境变量。支持 PID_PLEX_ROOT、PID_LINK_ROOT、PID_OMNIA_ROOT、PID_OMNIA_DATA、PID_PYTHON、PID_PLEX_PYTHON、PID_DATA 覆盖。LINK 的本地前端构建位于 output/pid-local/link-ui。PLEX 与万象志沿用各自已有的 dist。

运行 node scripts/pid-local/check.mjs 会在当前本地测试库新建随机测试用户，验证显式关联、原角色保留、拒绝重复绑定、退出与重新登录。如需隔离检查，请先停止当前服务，指定新的 PID_DATA 目录后再启动。网页入口的回归测试位于 tests/browser/pulian-universe.spec.ts。

## 成长星图

在本机入口登录后点击「成长星图」。返回星图、重新获得焦点或点击右侧刷新图标时更新。空心星表示没有可展示的记录，数据源故障、未关联账号会另行提示。每个星系的主星代表近期记录，用左右箭头翻看。选择「连成星座」后在不同星系各选一条作品，取名并保存。星座名称与记录引用只按 PID 保存在此浏览器，解除连线不会删除原作品。原记录离开近期范围后不会留存副本。

- 书库读取当前用户的完成与答题事件，以及同一浏览器、同一账号下的学习档案、章节测验和自测。浏览与打开页面不计入。
- PLEX 读取本人练习提交、带作答时间的已完成试炼。未验证归属的历史导入记录不参与。执行新 Python 代码仍需 PLEX 自身的判题环境。
- LINK 从关联账号读取已结束的课堂和训练日志。万象志从关联账号读取有内容的观察笔记和探究报告。
- 小 E 与星轨书库共用 HandbookRobot 和 /brand/handbook-e/xiao-e.glb。捂眼只由输入框焦点、明文显示状态触发。小 E 不读取密码。无 WebGL 时使用同一模型的静态画面。

复验时在两个独立 PowerShell 窗口的书库根目录都设置以下变量。第一个窗口执行 node scripts/pid-local/server.mjs，启动完成后在第二个窗口依次执行 node scripts/pid-local/check.mjs 与 node scripts/pid-local/check-growth.mjs。后者只在隔离库中补入一道选择题，通过四个本地 API 写入测试作品，检查空账号、账号隔离与退出失效。

    $env:PID_PORT='5214'
    $env:PID_ATLAS_PORT='42450'
    $env:PID_DATA="$env:LOCALAPPDATA/PulianUniverse/ReviewGrowth"

在第二个窗口额外设置 $env:PID_TEST_UI='1' 会让 check-growth.mjs 在接口检查后继续测试登录、捂眼、跨项目新增记录、连线持久化、手机视图和退出。使用 Playwright 自带 Chromium 或通过 PLAYWRIGHT_CHROMIUM_EXECUTABLE 指定本机 Chrome。测试凭据只在进程内传递。
