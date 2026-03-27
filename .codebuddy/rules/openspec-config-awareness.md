---
description: OpenSpec 配置感知规则。当涉及 openspec 相关操作（归档、新建变更、索引更新等）时，AI 必须先读取 openspec/config.yaml 中的 rules 配置并遵循其中的指令。
alwaysApply: true
---

# OpenSpec 配置感知

当你执行与 OpenSpec 相关的操作时（包括但不限于归档变更、新建变更、更新索引），
你 MUST 先读取项目中的 `openspec/config.yaml` 文件，检查其中的 `rules` 字段。

如果 `rules` 中存在与当前操作相关的规则（如 `rules.archive` 对应归档操作），
你 MUST 按照这些规则的顺序逐条执行。

如果 `openspec/config.yaml` 不存在或没有 `rules` 字段，则跳过此步骤。
