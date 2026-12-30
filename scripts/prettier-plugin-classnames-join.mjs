// 把 JSX 中超长（>60 字符）的 className 字符串拆成多个片段，用空格 join，
// 让每行都可读。保持 Node 16 兼容，因为 IntelliJ 的 Prettier 用系统 Node 运行。
import { builders } from 'prettier/doc'
import babel from 'prettier/plugins/babel'
import estree from 'prettier/plugins/estree'
import typescript from 'prettier/plugins/typescript'

const CLASSNAME_WIDTH = 60
const { hardline, indent, join } = builders

// 贪心切分：每段不超过 CLASSNAME_WIDTH
function chunkClasses(classes) {
  const lines = []
  let line = ''
  for (const token of classes.split(/\s+/)) {
    if (line === '') {
      line = token
    } else if (line.length + 1 + token.length <= CLASSNAME_WIDTH) {
      line += ` ${token}`
    } else {
      lines.push(line)
      line = token
    }
  }
  if (line !== '') lines.push(line)
  return lines
}

function quote(value) {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

// 只处理纯字符串属性：className="..."
function wrapClassNames(text) {
  return text.replace(/(^|\s)className="([^"]*)"/g, (match, lead, classes) => {
    const trimmed = classes.replace(/\s+/g, ' ').trim()
    if (trimmed.length <= CLASSNAME_WIDTH) return `${lead}className="${trimmed}"`
    const chunks = chunkClasses(trimmed)
    if (chunks.length < 2) return `${lead}className="${trimmed}"`
    const body = chunks.map((chunk) => `  ${quote(chunk)},`).join('\n')
    return `${lead}className={[\n${body}\n].join(' ')}`
  })
}

// 解析模板字符串内容，拆成字面量和 ${表达式} 两类片段
function parseTemplate(content) {
  const parts = []
  let literal = ''
  let i = 0
  while (i < content.length) {
    if (content[i] === '$' && content[i + 1] === '{') {
      let depth = 1
      let quoteChar = ''
      let j = i + 2
      while (j < content.length && depth > 0) {
        const char = content[j]
        if (quoteChar) {
          if (char === '\\') {
            j += 2
            continue
          }
          if (char === quoteChar) quoteChar = ''
        } else if (char === "'" || char === '"' || char === '`') {
          quoteChar = char
        } else if (char === '{') {
          depth += 1
        } else if (char === '}') {
          depth -= 1
        }
        j += 1
      }
      if (depth !== 0) return null
      parts.push({ type: 'literal', value: literal })
      parts.push({ type: 'expression', value: content.slice(i + 2, j - 1).trim() })
      literal = ''
      i = j
    } else {
      literal += content[i]
      i += 1
    }
  }
  parts.push({ type: 'literal', value: literal })
  return parts
}

// 带插值的模板字符串 className={`...`}：同样按片段拆开
function wrapTemplateClassNames(text) {
  return text.replace(/(^|\s)className={`([^`]*)`}/g, (match, lead, content) => {
    const parts = parseTemplate(content)
    if (!parts) return match
    const normalized = parts
      .map((part) => part.value.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join(' ')
    if (normalized.length <= CLASSNAME_WIDTH) {
      return content === normalized ? match : `${lead}className={\`${normalized}\`}`
    }
    const elements = []
    for (const part of parts) {
      if (part.type === 'expression') {
        elements.push(`(${part.value})`)
        continue
      }
      const trimmedPart = part.value.replace(/\s+/g, ' ').trim()
      if (trimmedPart) {
        for (const chunk of chunkClasses(trimmedPart)) elements.push(quote(chunk))
      }
    }
    if (elements.length < 2) return match
    const body = elements.map((element) => `  ${element},`).join('\n')
    return `${lead}className={[\n${body}\n].join(' ')}`
  })
}

function withClassNames(parser) {
  return {
    ...parser,
    preprocess: (text) => wrapTemplateClassNames(wrapClassNames(text))
  }
}

export const parsers = {
  babel: withClassNames(babel.parsers.babel),
  'babel-ts': withClassNames(babel.parsers['babel-ts']),
  typescript: withClassNames(typescript.parsers.typescript)
}

// 判断数组是否就是 className={[...].join(' ')} 里的那个数组
function isClassNameJoinArray(path) {
  const member = path.getParentNode()
  if (!member || member.type !== 'MemberExpression') return false
  const { property } = member
  const name = member.computed ? property && property.value : property && property.name
  if (name !== 'join') return false
  const call = path.getParentNode(1)
  if (!call || call.type !== 'CallExpression' || call.callee !== member) return false
  const container = path.getParentNode(2)
  if (!container || container.type !== 'JSXExpressionContainer') return false
  const attr = path.getParentNode(3)
  return !!attr && attr.type === 'JSXAttribute' && attr.name.name === 'className'
}

// 只有超过阈值才强制折行，手写的短数组保持原样
function isLongArray(node) {
  const text = node.elements
    .map((element) => (element && typeof element.value === 'string' ? element.value : ''))
    .join(' ')
  return text.length > CLASSNAME_WIDTH
}

const basePrint = estree.printers.estree.print

export const printers = {
  estree: {
    ...estree.printers.estree,
    print(path, options, print) {
      // 强制每段单独一行，避免 Prettier 在 60~100 字符区间把数组合并回一行
      if (
        path.node &&
        path.node.type === 'ArrayExpression' &&
        isLongArray(path.node) &&
        isClassNameJoinArray(path)
      ) {
        const elements = path.map(print, 'elements')
        return ['[', indent([hardline, join([',', hardline], elements)]), hardline, ']']
      }
      return basePrint(path, options, print)
    }
  }
}
