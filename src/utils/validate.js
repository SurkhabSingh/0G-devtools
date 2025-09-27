// packages/sdk/src/utils/validate.js
export function requireHex(value, name = "value") {
  if (typeof value !== "string" || !value.startsWith("0x")) {
    throw new Error(`${name} must be 0x-prefixed hex string`);
  }
}
