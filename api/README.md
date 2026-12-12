# api（接口层）约定

本目录是业务方唯一允许新增接口文件的目录。文件命名用小写短横线，例如 `user.uts`。

## 怎么写

- 一个业务域一个 `*.uts` 文件；文件里只做「组装参数 → 调 `utils/request.uts` 的 `request` → 按 `types/api.uts` 的类型取数据」。
- **不许在本目录直接调用 `uni.request`**（uni-app 请求接口），所有网络请求走框架唯一出口。
- 后端返回字段只能用 `types/api.uts` 已定义的字段；需要新增字段时停下报告框架维护者。
- 环境、远端地址、响应约定、数据源、认证提供方与超时统一由 `config/app.uts` 选中的配置变体提供，接口文件不许写死域名或假数据开关。
- Bearer（不记名令牌）应用的认证提供方必须与数据源匹配：`mock` 配模拟数据，`pro` 和 `password` 配远端数据；`password` 还必须在 `auth.password` 中写全登录契约。启动校验会拒绝不合法组合。

## 示例形态（仅描述，不是可直接运行的代码）

`request(options)` 是本框架封装后的请求函数，参数含 `url` / `method` / `data` / `header` / `timeout` / `auth`；成功与失败都通过回调返回，返回值按配置的响应约定解包为 `types/api.uts` 定义的类型。具体签名以 `utils/request.uts` 的源码为准。
