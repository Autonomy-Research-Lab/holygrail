import { parse } from '@babel/parser';
import traverse from '@babel/traverse';

export function parseToAst(code, filename = 'file.js') {
  return parse(code, {
    sourceType: 'module',
    plugins: ['jsx', 'classProperties', 'optionalChaining', 'nullishCoalescingOperator']
  });
}

export function findConsoleLogs(ast) {
  const hits = [];
  traverse.default(ast, {
    CallExpression(path) {
      const callee = path.node.callee;
      if (callee && callee.object && callee.object.name === 'console') {
        hits.push({ loc: path.node.loc, code: path.toString() });
      }
    }
  });
  return hits;
}

export function collectImportSpecifiers(ast) {
  const imports = [];
  traverse.default(ast, {
    ImportDeclaration(path) {
      for (const spec of path.node.specifiers) {
        imports.push({ local: spec.local.name, source: path.node.source.value });
      }
    }
  });
  return imports;
}

export function findPatternsInStrings(ast, regex) {
  const hits = [];
  traverse.default(ast, {
    StringLiteral(path) {
      if (regex.test(path.node.value)) hits.push({ loc: path.node.loc, value: path.node.value });
    }
  });
  return hits;
}
