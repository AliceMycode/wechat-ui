/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-ali'],
  rules: {
    // 放行 Tailwind 指令，否则会被判为未知 at-rule
    'at-rule-no-unknown': [
      true,
      { ignoreAtRules: ['tailwind', 'apply', 'layer', 'config', 'screen'] }
    ]
  }
}
