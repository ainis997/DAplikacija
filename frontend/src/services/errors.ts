import { AbiCoder } from "ethers";

type UnknownRecord = Record<string, unknown>;

function readMessage(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const text = value.trim();
  if (!text || /^0x[0-9a-f]+$/i.test(text)) return null;
  return text;
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function isHexData(value: unknown): value is string {
  return typeof value === "string" && /^0x[0-9a-f]+$/i.test(value);
}

function extractRevertReason(text: string): string | null {
  const reasonString = text.match(
    /reverted with reason string ['"]([^'"]+)['"]/i
  )?.[1];
  if (reasonString) return reasonString.trim();

  const executionRevert = text.match(
    /(?:execution )?revert(?:ed)?(?::| with reason:)?\s*(.+)$/i
  )?.[1];
  if (executionRevert) {
    const cleaned = executionRevert
      .replace(/^['"]|['"][,.]?$|["']$/g, "")
      .replace(/\s*\(action=.*$/i, "")
      .replace(/\s*\(data=.*$/i, "")
      .trim();
    if (cleaned && !/^0x[0-9a-f]+$/i.test(cleaned)) return cleaned;
  }

  return null;
}

function decodeErrorStringData(data: unknown): string | null {
  if (
    !isHexData(data) ||
    data.length < 74 ||
    data.slice(0, 10).toLowerCase() !== "0x08c379a0"
  ) return null;

  try {
    const decoded = AbiCoder.defaultAbiCoder().decode(
      ["string"],
      `0x${data.slice(10)}`
    );
    return readMessage(decoded[0]);
  } catch {
    return null;
  }
}

function findHexData(value: unknown): string | null {
  if (isHexData(value) && value.length >= 74) return value;
  if (!isRecord(value)) return null;

  for (const nested of Object.values(value)) {
    const hexData = findHexData(nested);
    if (hexData) return hexData;
  }

  return null;
}

function collectErrorMessages(error: UnknownRecord): string[] {
  const messages: string[] = [];

  for (const key of ["reason", "revert", "shortMessage", "message"]) {
    const message = readMessage(error[key]);
    if (message) messages.push(message);
  }

  for (const key of ["error", "data", "info"]) {
    const nested = error[key];
    if (isRecord(nested)) {
      messages.push(...collectErrorMessages(nested));
    } else {
      const message = readMessage(nested);
      if (message) messages.push(message);
    }
  }

  return messages;
}

export function gautKlaidosTeksta(error: unknown): string {
  if (!isRecord(error)) {
    return "Įvyko nežinoma klaida.";
  }

  if (error.code === 4001 || error.code === "ACTION_REJECTED") {
    return "Transakcija buvo atmesta MetaMask piniginėje.";
  }

  if (error.code === "INSUFFICIENT_FUNDS") {
    return "Nepakanka ETH piniginėje šiai operacijai.";
  }

  if (error.code === "UNPREDICTABLE_GAS_LIMIT") {
    const messages = collectErrorMessages(error);
    for (const message of messages) {
      const revertReason = extractRevertReason(message);
      if (revertReason) return revertReason;
    }
  }

  if (error.code === -32603) {
    const messages = collectErrorMessages(error);
    if (messages.some((message) =>
      message.toLowerCase().includes("failed to fetch")
    )) {
      return "Nepavyko prisijungti prie Hardhat Local tinklo. Patikrinkite, ar Hardhat node veikia adresu http://127.0.0.1:8545.";
    }
  }

  const messages = collectErrorMessages(error);

  for (const message of messages) {
    const revertReason = extractRevertReason(message);
    if (revertReason) return revertReason;
  }

  for (const key of ["reason", "revert"]) {
    const message = readMessage(error[key]);
    if (message) return message;
  }

  for (const message of messages) {
    if (
      !message.toLowerCase().includes("missing revert data") &&
      !message.toLowerCase().includes("could not coalesce") &&
      !/^0x[0-9a-f]+$/i.test(message)
    ) {
      return message;
    }
  }

  const hexData = findHexData(error);
  const decodedReason = decodeErrorStringData(hexData);
  if (decodedReason) return decodedReason;

  return "Nepavyko vykdyti operacijos. Patikrinkite tinklą ir bandykite dar kartą.";
}
