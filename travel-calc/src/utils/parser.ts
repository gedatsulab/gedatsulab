/**
 * Custom recursive-descent arithmetic expression parser & evaluator.
 * Strictly avoids eval() or Function() execution.
 *
 * Supported operators: + , - (or −) , * (or ×) , / (or ÷) , %
 * Standard operator precedence: % binds to factor, (×, ÷) bind tighter than (+, −).
 * Percentage semantics:
 *   - Standalone or in ×/÷: 15% => 0.15, 200 × 15% => 30
 *   - In +/−: 100 + 15% => 115, 250 − 20% => 200
 */

export type OperatorChar = '+' | '-' | '*' | '/';
export type EvalErrorCode = 'DIV_BY_ZERO' | 'INVALID_FORMAT';

type Token =
  | { type: 'number'; value: number }
  | { type: 'op'; value: OperatorChar }
  | { type: 'percent' };

export interface EvalResult {
  value: number | null;
  errorCode: EvalErrorCode | null;
  hasOperator: boolean;
}

const DISPLAY_OP_MAP: Record<string, OperatorChar> = {
  '+': '+',
  '-': '-',
  '−': '-',
  '*': '*',
  '×': '*',
  '/': '/',
  '÷': '/',
};

export function normalizeOperator(ch: string): OperatorChar | null {
  return DISPLAY_OP_MAP[ch] ?? null;
}

export function isOperatorChar(ch: string): boolean {
  return normalizeOperator(ch) !== null;
}

export function roundFloatDrift(num: number): number {
  if (!Number.isFinite(num)) return num;
  return Math.round((num + Number.EPSILON) * 1e10) / 1e10;
}

function tokenize(raw: string): {
  tokens: Token[];
  hasOperator: boolean;
  errorCode: EvalErrorCode | null;
} {
  const cleaned = raw.replace(/\s+/g, '');
  if (!cleaned) {
    return { tokens: [{ type: 'number', value: 0 }], hasOperator: false, errorCode: null };
  }

  // Strip trailing binary operator(s) so mid-expression typing evaluates smoothly,
  // while preserving trailing '%' because '%' is a postfix unary operator.
  let trimmed = cleaned;
  let hadTrailingOp = false;
  while (trimmed.length > 0 && isOperatorChar(trimmed[trimmed.length - 1])) {
    trimmed = trimmed.slice(0, -1);
    hadTrailingOp = true;
  }

  if (!trimmed) {
    return { tokens: [{ type: 'number', value: 0 }], hasOperator: hadTrailingOp, errorCode: null };
  }

  const tokens: Token[] = [];
  let hasOperator = hadTrailingOp;
  let i = 0;

  while (i < trimmed.length) {
    const ch = trimmed[i];
    if (ch === '%') {
      tokens.push({ type: 'percent' });
      hasOperator = true;
      i++;
      continue;
    }

    const op = normalizeOperator(ch);
    if (op !== null) {
      tokens.push({ type: 'op', value: op });
      if (i > 0) {
        hasOperator = true;
      }
      i++;
      continue;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let dotCount = 0;
      while (i < trimmed.length) {
        const c = trimmed[i];
        if (c >= '0' && c <= '9') {
          numStr += c;
          i++;
        } else if (c === '.') {
          dotCount++;
          if (dotCount > 1) {
            return { tokens: [], hasOperator, errorCode: 'INVALID_FORMAT' };
          }
          numStr += c;
          i++;
        } else {
          break;
        }
      }

      if (numStr === '.') {
        tokens.push({ type: 'number', value: 0 });
      } else {
        const parsed = Number(numStr);
        if (!Number.isFinite(parsed)) {
          return { tokens: [], hasOperator, errorCode: 'INVALID_FORMAT' };
        }
        tokens.push({ type: 'number', value: parsed });
      }
      continue;
    }

    return { tokens: [], hasOperator, errorCode: 'INVALID_FORMAT' };
  }

  return { tokens, hasOperator, errorCode: null };
}

interface TermValue {
  value: number;
  isPercent: boolean;
}

class Parser {
  private pos = 0;
  private readonly tokens: Token[];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token | undefined {
    const tok = this.tokens[this.pos];
    this.pos++;
    return tok;
  }

  parseExpression(): number {
    let left = this.parseTerm().value;
    while (true) {
      const next = this.peek();
      if (next?.type === 'op' && (next.value === '+' || next.value === '-')) {
        this.consume();
        const right = this.parseTerm();
        const delta = right.isPercent ? left * right.value : right.value;
        left = next.value === '+' ? left + delta : left - delta;
      } else {
        break;
      }
    }
    return left;
  }

  private parseTerm(): TermValue {
    let left = this.parseFactor();
    while (true) {
      const next = this.peek();
      if (next?.type === 'op' && (next.value === '*' || next.value === '/')) {
        this.consume();
        const right = this.parseFactor();
        if (next.value === '*') {
          left = { value: left.value * right.value, isPercent: false };
        } else {
          if (right.value === 0) {
            throw new Error('DIV_BY_ZERO');
          }
          left = { value: left.value / right.value, isPercent: false };
        }
      } else {
        break;
      }
    }
    return left;
  }

  private parseFactor(): TermValue {
    const next = this.peek();
    if (next?.type === 'op' && (next.value === '+' || next.value === '-')) {
      this.consume();
      const inner = this.parseFactor();
      return {
        value: next.value === '-' ? -inner.value : inner.value,
        isPercent: inner.isPercent,
      };
    }
    if (next?.type === 'number') {
      this.consume();
      let val = next.value;
      let isPercent = false;
      while (this.peek()?.type === 'percent') {
        this.consume();
        val = val / 100;
        isPercent = true;
      }
      return { value: val, isPercent };
    }
    throw new Error('SYNTAX_ERROR');
  }

  isAtEnd(): boolean {
    return this.pos >= this.tokens.length;
  }
}

export function evaluateExpression(raw: string): EvalResult {
  const { tokens, hasOperator, errorCode } = tokenize(raw);
  if (errorCode) {
    return { value: null, errorCode, hasOperator };
  }
  if (tokens.length === 0) {
    return { value: 0, errorCode: null, hasOperator };
  }

  try {
    const parser = new Parser(tokens);
    const result = parser.parseExpression();
    if (!parser.isAtEnd() || !Number.isFinite(result)) {
      return { value: null, errorCode: 'INVALID_FORMAT', hasOperator };
    }
    return {
      value: roundFloatDrift(result),
      errorCode: null,
      hasOperator,
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'DIV_BY_ZERO') {
      return { value: null, errorCode: 'DIV_BY_ZERO', hasOperator };
    }
    return { value: null, errorCode: 'INVALID_FORMAT', hasOperator };
  }
}

/**
 * Format an arithmetic result as a clean calculator input string (no commas).
 */
export function formatPlainNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  const rounded = roundFloatDrift(val);
  if (rounded === 0) return '0';
  if (Math.abs(rounded) < 1e12) {
    const fixed = rounded.toFixed(10).replace(/\.?0+$/, '');
    return fixed === '-0' ? '0' : fixed.replace('-', '−');
  }
  return String(Math.round(rounded)).replace('-', '−');
}

/**
 * Format a currency amount with thousands separators and appropriate decimal places.
 */
export function formatCurrencyAmount(val: number, decimals: number): string {
  if (!Number.isFinite(val)) return '0';
  const abs = Math.abs(val);
  const effectiveDecimals =
    decimals === 0
      ? abs > 0 && abs < 1
        ? 2
        : 0
      : decimals;

  return new Intl.NumberFormat('ja-JP', {
    minimumFractionDigits: 0,
    maximumFractionDigits: effectiveDecimals,
  }).format(val);
}

/**
 * Format expression tokens with comma separators on numbers for readability.
 */
export function formatDisplayExpression(expr: string): string {
  if (!expr) return '0';
  return expr.replace(/\d+(?:\.\d*)?|\.\d+/g, (match) => {
    if (match.startsWith('.')) return match;
    const [intPart, decPart] = match.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  });
}
