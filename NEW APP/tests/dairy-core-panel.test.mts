import assert from "node:assert/strict";
import test from "node:test";
import { DairyCorePanel, listOf } from "../src/sections/pastures/DairyCorePanel.tsx";

// Expands function components into plain vnodes so the tree can be inspected
// without a DOM. Any component that throws while rendering fails the test.
function expand(node: unknown): unknown {
  if (node == null || typeof node !== "object") return node;
  if (Array.isArray(node)) return node.map(expand);
  const vnode = node as { type: unknown; props: Record<string, unknown> };
  if (typeof vnode.type === "function") {
    return expand((vnode.type as (p: unknown) => unknown)(vnode.props));
  }
  const children = vnode.props?.children;
  return { ...vnode, props: { ...vnode.props, children: expand(children) } };
}

function textOf(node: unknown): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  const props = (node as { props?: { children?: unknown } }).props;
  return textOf(props?.children);
}

// Shape exported by the Montana RF demo save: the mod's JSON writer encodes an
// empty Lua table as {} rather than [].
function dairyWithBreeds(breeds: unknown) {
  return {
    active: true,
    enabled: true,
    detected: true,
    byFarm: {
      "1": {
        barns: [
          {
            barnId: "barn-1",
            name: "Cow barn",
            breedSurface: {
              herd: { available: true, breeds, totalMilkingHeadcount: 0 },
              milk: [{ available: true, breeds, fillType: "MILK", litres: 0, unknownLitres: 0 }],
            },
          },
        ],
      },
    },
  } as never;
}

test("listOf treats a non-array as empty", () => {
  assert.deepEqual(listOf({} as never), []);
  assert.deepEqual(listOf(undefined), []);
  assert.deepEqual(listOf(null), []);
  assert.deepEqual(listOf([{ name: "Holstein", value: 3 }]), [{ name: "Holstein", value: 3 }]);
});

test("Dairy Core panel renders when the export sends empty breed lists as {}", () => {
  assert.doesNotThrow(() => expand(DairyCorePanel({ dairy: dairyWithBreeds({}), farmId: 1 })));
});

test("Dairy Core panel still lists breeds sent as an array", () => {
  const tree = expand(
    DairyCorePanel({ dairy: dairyWithBreeds([{ name: "Holstein", value: 12 }]), farmId: 1 }),
  );
  assert.match(textOf(tree), /Holstein/);
});
