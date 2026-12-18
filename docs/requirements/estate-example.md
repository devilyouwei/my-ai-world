# 庄园示例｜建造代码与几何检查

[需求目录](README.md) · [项目首页](../../README.md)

对应[阶段 B 的庄园需求与组件目录](phase-b-building.md)。本页只验证示例数据和几何约束。

## 建造代码样本

样本使用 32 m × 32 m 的平坦用地，可由[相邻基础地块拼接](land-grid.md#相邻土地如何拼接)得到。此处尺寸仅用于样例，检查器不验证跨格产权和拼接连通性。用地局部原点在西北地面，X 向东，Y 向上，Z 向南。每条指令是 `[组件 ID, x, y, z]`，坐标为整数米，锚点取包围盒西北下角，固定朝向。占地区间左闭右开，允许共边。此子集只接受地面模块，旋转、叠层、斜坡地基留待后续版本定义。

```json
{
  "format": "build/1",
  "catalog": "estate/1",
  "place": [
    ["hall",     4, 0,  4],
    ["wing",    12, 0,  4],
    ["garage",  22, 0,  4],
    ["garden",  10, 0, 16],
    ["pool",    10, 0, 24],
    ["path",     7, 0, 12],
    ["drive",   22, 0, 12]
  ]
}
```

主厅和侧翼共用 X = 12 的接缝。步道宽 2 m，从主厅南门延伸至南界。车道宽 6 m，与车库等宽。花园和泳池之间留 2 m。以下尺寸为预制件占地包围范围，实际房间内部要空出来供人行走。

## 可复核的最小检查

下段 TypeScript 是文档内的几何检查样例。目录值依次为宽、高、深，单位米。模拟地形以 1 m 网格标记海面，检查组件覆盖的每个格子，特别测试只有房角压到海水的情况。下段不调用模型、引擎或数据库。

```typescript
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const doc = readFileSync("docs/requirements/estate-example.md", "utf8")
const block = doc.match(/^```json\r?\n([\s\S]*?)^```/m)
assert.ok(block, "找不到庄园建造代码")
const sample = JSON.parse(block[1])
const sizes = new Map<string, [number, number, number]>([
  ["hall",   [8, 4, 8]],  ["wing",   [8, 4, 8]],
  ["garage", [6, 4, 8]],  ["garden", [8, 2, 6]],
  ["pool",   [10, 2, 6]], ["path",   [2, 0.1, 20]],
  ["drive",  [6, 0.1, 20]]
])

function check(plan: unknown, sea = new Set<string>()) {
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) return "FORMAT"
  const p = plan as Record<string, unknown>
  if (Object.keys(p).sort().join("|") !== "catalog|format|place" ||
      p.format !== "build/1" || p.catalog !== "estate/1" ||
      !Array.isArray(p.place) || !p.place.length || p.place.length > 32) return "FORMAT"
  const used = new Set<string>()
  for (const row of p.place) {
    if (!Array.isArray(row) || row.length !== 4) return "FORMAT"
    const [id, x, y, z] = row
    const box = sizes.get(id)
    if (!box) return "MODULE"
    const [w, h, d] = box
    if (![x, y, z].every(Number.isSafeInteger) || y !== 0 ||
        x < 0 || z < 0 || x + w > 32 || z + d > 32 || y + h > 8) return "BOUNDS"
    for (let i = x; i < x + w; i++) {
      for (let j = z; j < z + d; j++) {
        const cell = i + "," + j
        if (sea.has(cell)) return "WATER"
        if (used.has(cell)) return "OVERLAP"
        used.add(cell)
      }
    }
  }
  return { modules: p.place.length, area: used.size }
}

const hall = ["hall", 4, 0, 4]
const layout = (...place: unknown[]) => ({ ...sample, place })
assert.deepEqual(check(sample), { modules: 7, area: 444 })
assert.equal(check(sample, new Set(["11,11"])), "WATER")
assert.equal(check(layout(["hall", 25, 0, 4])), "BOUNDS")
assert.equal(check(layout(["hall", 4, 1, 4])), "BOUNDS")
assert.equal(check(layout(hall, ["wing", 11, 0, 4])), "OVERLAP")
assert.equal(check(layout(["script", 0, 0, 0])), "MODULE")
assert.equal(check({ ...sample, owner: "other" }), "FORMAT")
assert.equal(check(layout(...Array(33).fill(hall))), "FORMAT")
console.log("8 checks passed", check(sample))
```

在项目根目录使用 Node.js 24 运行以下命令。它只提取上面的检查器，读取同一文档中的 JSON 作为数据。预期结果为 8 项断言通过，7 个模块合计占地 444 m²。

```sh
awk '/^```typescript$/ {show=1; next} /^```$/ {show=0} show' docs/requirements/estate-example.md | node --input-type=module-typescript
```
