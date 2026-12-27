/** Sums typed into an amount, such as 120+45×2. Whole numbers inside, so no floating point. */
const SCALE = BigInt(1_000_000);
const ZERO = BigInt(0);
const OPERATORS = "+-*/";

export const plain = (v: string) => v.replace(/[,\s]/g, "").replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");

function parse(v: string): bigint {
  const [whole, part = ""] = v.split(".");
  return BigInt(whole || "0") * SCALE + BigInt(part.slice(0, 6).padEnd(6, "0"));
}

function toMoney(v: bigint): string {
  const negative = v < ZERO;
  const cents = ((negative ? -v : v) + BigInt(5_000)) / BigInt(10_000);
  const s = cents.toString().padStart(3, "0");
  return `${negative && cents > ZERO ? "-" : ""}${s.slice(0, -2)}.${s.slice(-2)}`;
}

/** Works out a sum. Anything that is not a sum comes back unchanged for the usual checks. */
export function calculate(input: string): string {
  const text = plain(input).replace(/[+\-*/]+$/, "");
  if (!/^(\d+\.?\d*|\.\d+)([+\-*/](\d+\.?\d*|\.\d+))+$/.test(text)) return text;
  const tokens = text.match(/\d+\.?\d*|\.\d+|[+\-*/]/g)!;
  const terms = [parse(tokens[0])];
  for (let i = 1; i < tokens.length; i += 2) {
    const n = parse(tokens[i + 1]);
    const last = terms.length - 1;
    if (tokens[i] === "*") terms[last] = (terms[last] * n) / SCALE;
    else if (tokens[i] === "/") {
      if (n === ZERO) return "";
      terms[last] = (terms[last] * SCALE) / n;
    } else terms.push(tokens[i] === "-" ? -n : n);
  }
  return toMoney(terms.reduce((a, b) => a + b, ZERO));
}

export const isSum = (v: string) => /\d[+\-*/]\.?\d/.test(plain(v));

/** The amount after one key on the keypad. */
export function pressKey(current: string, key: string): string {
  const v = plain(current);
  if (key === "back") return v.slice(0, -1);
  if (OPERATORS.includes(key)) return v === "" ? "" : OPERATORS.includes(v.slice(-1)) ? v.slice(0, -1) + key : v + key;
  const number = v.split(/[+\-*/]/).pop()!;
  if (v.length >= 32) return v;
  if (key === ".") return number.includes(".") ? v : number === "" ? `${v}0.` : `${v}.`;
  if (/\.\d{2}$/.test(number) || /^\d{13}$/.test(number)) return v;
  return number === "0" ? v.slice(0, -1) + key : v + key;
}

/** Shows a sum with grouped digits and proper signs. */
export function prettySum(v: string, locale: string): string {
  const group = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return plain(v)
    .replace(/\d+(\.\d*)?/g, (n) => {
      const [whole, part] = n.split(".");
      return group.format(BigInt(whole)) + (part === undefined ? "" : `.${part}`);
    })
    .replaceAll("*", " × ").replaceAll("/", " ÷ ").replaceAll("-", " − ").replaceAll("+", " + ");
}
