// 開発依存の型から、利用者に必要な構造だけを展開する。互換性は lint の型検査で確認する。
import ts from "typescript";
import { writeFileSync } from "node:fs";

const file = "tests/insight-provider.types.ts";
const program = ts.createProgram([file], { module: ts.ModuleKind.NodeNext, strict: true });
const checker = program.getTypeChecker();
const source = program.getSourceFile(file);
const analyzer = source.statements.find(s => s.moduleSpecifier?.text === "agent-contracts-analyzer");
const printer = ts.createPrinter();
const types = ["ExternalInsight", "InsightQuery"].map(name => {
  const symbol = analyzer.importClause.namedBindings.elements.find(e => e.name.text === name);
  const type = checker.getTypeAtLocation(symbol.name);
  if (!(type.flags & ts.TypeFlags.Object)) throw new Error(name + " の型を解決できません");
  const node = checker.typeToTypeNode(type, undefined, ts.NodeBuilderFlags.MultilineObjectLiterals | ts.NodeBuilderFlags.InTypeAlias | ts.NodeBuilderFlags.NoTruncation);
  return "export type " + name + " = " + printer.printNode(ts.EmitHint.Unspecified, node, source) + ";";
});
writeFileSync("src/generated/insight.ts", "// node scripts/generate-insight.mjs で生成。\n" + types.join("\n") + "\n");
