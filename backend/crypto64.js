import dotenv from "dotenv";
import Buffer from "buffer";
dotenv.config();
const env = globalThis.process?.env ?? {};

const rawKey = String(env.ENCRYPTION_KEY_64 || "0123456789abcdef");
const keyHex = rawKey.replace(/[^0-9a-fA-F]/g, "").padEnd(16, "0").slice(0, 16).toLowerCase();
const KEY = BigInt(`0x${keyHex}`);

const BLOCK_SIZE = 8;

function padBuffer(buffer) {
  const padLength = BLOCK_SIZE - (buffer.length % BLOCK_SIZE) || BLOCK_SIZE;
  return Buffer.concat([buffer, Buffer.alloc(padLength, padLength)]);
}

function unpadBuffer(buffer) {
  const padLength = buffer[buffer.length - 1];
  if (padLength <= 0 || padLength > BLOCK_SIZE) return buffer;
  return buffer.slice(0, buffer.length - padLength);
}

function toBigInt64(buffer) {
  return BigInt(`0x${buffer.toString("hex")}`);
}

function fromBigInt64(value) {
  const hex = value.toString(16).padStart(16, "0");
  return Buffer.from(hex, "hex");
}

function roundKey(round) {
  const high = (KEY >> 32n) & 0xffffffffn;
  const low = KEY & 0xffffffffn;
  return ((round % 2 === 0 ? high : low) ^ BigInt(round * 0x01010101)) & 0xffffffffn;
}

function feistelFunction(right, round) {
  const key = roundKey(round);
  return (right ^ key) & 0xffffffffn;
}

function encryptBlock(block) {
  let left = (block >> 32n) & 0xffffffffn;
  let right = block & 0xffffffffn;

  for (let round = 0; round < 8; round += 1) {
    const newLeft = right;
    const f = feistelFunction(right, round);
    right = left ^ f;
    left = newLeft;
  }

  return (left << 32n) | right;
}

function decryptBlock(block) {
  let left = (block >> 32n) & 0xffffffffn;
  let right = block & 0xffffffffn;

  for (let round = 7; round >= 0; round -= 1) {
    const newRight = left;
    const f = feistelFunction(left, round);
    left = right ^ f;
    right = newRight;
  }

  return (left << 32n) | right;
}

export function encrypt64(value) {
  const buffer = padBuffer(Buffer.from(String(value), "utf8"));
  const encryptedBlocks = [];

  for (let offset = 0; offset < buffer.length; offset += BLOCK_SIZE) {
    const block = toBigInt64(buffer.subarray(offset, offset + BLOCK_SIZE));
    const encrypted = encryptBlock(block);
    encryptedBlocks.push(fromBigInt64(encrypted));
  }

  return Buffer.concat(encryptedBlocks).toString("base64");
}

export function decrypt64(value) {
  const buffer = Buffer.from(String(value), "base64");
  const decryptedBlocks = [];

  for (let offset = 0; offset < buffer.length; offset += BLOCK_SIZE) {
    const block = toBigInt64(buffer.subarray(offset, offset + BLOCK_SIZE));
    const decrypted = decryptBlock(block);
    decryptedBlocks.push(fromBigInt64(decrypted));
  }

  return unpadBuffer(Buffer.concat(decryptedBlocks)).toString("utf8");
}
