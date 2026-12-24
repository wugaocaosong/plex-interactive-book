# P13 汇报手册

本机入口 http://127.0.0.1:5190/sign-in 。启动和账号初始化沿用 P12。建议使用演示账号，先登录再打开以下路径。

|入口|演示动作|
|---|---|
|/read/cover|鼠标悬停标题，再沿书页边缘移动|
|/library/plex-programming/contents|观察流星、模型转身和视线跟随。暂停公转会停止额外运动|
|/read/unit/monty/rules#paper-doors@0|三门问题，先选门，再讨论换门|
|/read/chapter_array_and_linkedlist/josephus#paper-ring@0|约瑟夫环|
|/read/unit/lab/dispatch#paper-dispatch@0|星际配送|
|/read/chapter_divide_and_conquer/divide_and_conquer#paper-merge@0|星舰分治|

实验舱四个瓶子直接定位上表正文，拓展挑战单独保留原实验日志与星章。全部实验支持滚轮、箭头和触控。

小 E 的聊天记录按登录账号保存在当前标签页，退出时清理。问候可试听、切换音色和语速。语音输入需要麦克风权限，听写文本可修改后发送。自定义服务配置只在当前组件内存中有效，切换前请留存所需回答。仅使用可信、允许跨域且支持 OpenAI Chat Completions SSE 的服务。

本机 PLEX 先审查回答，再分段推送。图片在本机使用 Tesseract 识别中英文，请校对后发送。图形推理需要选择有视觉能力的自定义模型。OCR 文件在 npm run assets 时从锁定的依赖复制到 web/public/ocr。

验收覆盖正式构建、真实登录、本机模型答疑、图片文字识别、自定义接口模拟、预览字号、四个正文入口和窄屏操作。