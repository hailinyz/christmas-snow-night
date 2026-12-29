# Christmas Snow Night · 圣诞雪夜

一个可以送给喜欢的人的 3D 圣诞网站：会生长的圣诞树、冰湖、小木屋、水晶球、照片星河，还有小游戏。直接用 WebGL2 写成，没有用 Three.js，不用安装，双击就能打开。

A 3D Christmas gift site in raw WebGL2, with no framework and no build step. Open `index.html` and play.

**[▶ 在线预览 · Live demo](https://hailinyz.github.io/christmas-snow-night/)**

[![圣诞树](docs/tree.jpg)](https://hailinyz.github.io/christmas-snow-night/)

第一次打开要下载约 10 MB，请等十几秒。

## 打开

下载整个文件夹，用 Chrome 或 Edge 双击 `index.html`。电脑和手机都能用。

## 改成你自己的

- **文字和名字**：改 `config.js`，里面每一项都有说明。游戏介绍里的“小雪”和“小松”写在 `index.html` 里，可以直接搜索替换。
- **照片**：放进 `photos/`，在 `config.js` 的 `ornaments` 里写上文件名，再运行 `python tools/photos.py`（先 `pip install pillow`）。

> 仓库里的图片都是网站自己的画面。如果你把真实照片放进去，不要上传到公开的仓库。注意 `photos/photos.js` 里也有照片。

## 有什么

- 圣诞树、冰湖、小木屋、水晶球、星河等场景，都可以自由转动镜头
- 雪夜冒险、雪橇、雪球对决等小游戏
- 摄像头手势控制：识别在你自己的电脑上完成，画面不会上传
- 代码合成的圣诞音乐，旋律来自公有领域

## 放到网上（可以不做）

可以加一扇“大门”，只有指定的邮箱收到验证码才能进来：

- Cloudflare：看 [cloud/上线步骤.md](cloud/上线步骤.md)
- 自己的服务器：看 [gate/使用说明.md](gate/使用说明.md)

先把 `cloud/worker.mjs`（或 `gate/server.mjs`）里的 `GUESTS`、`SENDER` 和 `cloud/wrangler.jsonc` 里的网址换成你自己的。

**关于来访记录**：Cloudflare 版会记下客人每次玩的开始和结束时间，保存 60 天，主人能看到。客人的「更多」菜单里有一行字说明这件事。请保留这行字，并提前告诉对方。

## 许可

代码使用 [MIT](LICENSE) 许可。`hand-data.js` 包含 Google MediaPipe Tasks Vision，使用 [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) 许可，不属于本项目的 MIT 部分。
