# mocks（假数据）约定

模拟数据由 `config/app.uts` 选中的配置变体中的 `network.dataSource` 控制：开发与测试环境可使用 `mock`，生产环境禁止；发布前还必须通过 `npm run release:check` 的 `prod + remote` 检查。

当前实现集中在 `services/mock.uts`，只从 `utils/request.uts` 的唯一网络出口消费，不直接调用 `uni.request`。业务方需要新增模拟接口时：

- 先报告框架维护者，由维护者在 `types/api.uts` 的字段契约内补充 `services/mock.uts` 的路由与数据；
- 不许在 `pages/`、`api/` 或 `utils/` 里另写假数据开关；
- 假数据字段必须与真实契约一致，不许发明字段；未知路由必须返回明确失败。
