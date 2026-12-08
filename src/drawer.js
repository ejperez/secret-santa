function randomInt(min, max) {
  if (max === undefined) {
    max = min;
    min = 0;
  }

  if (!Number.isInteger(min) || !Number.isInteger(max)) {
    throw new TypeError("min and max must be safe integers");
  }
  if (min >= max) {
    throw new RangeError("max must be greater than min");
  }

  const range = max - min;
  if (range > 0xffffffff) {
    throw new RangeError("Range must be <= 4294967295 (2^32 - 1)");
  }

  // Rejection sampling to eliminate modulo bias
  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - (maxUint32 % range);
  const array = new Uint32Array(1);

  let value;
  do {
    crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);

  return min + (value % range);
}

function secureShuffle(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);

    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function createUniqueHash() {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = [...bytes]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export function drawNames(participants, exclusions = {}) {
  if (participants.length < 2) {
    throw new Error("At least 2 participants are required.");
  }

  if (new Set(participants).size !== participants.length) {
    throw new Error("Participant names must be unique.");
  }

  if (
    exclusions === null ||
    typeof exclusions !== "object" ||
    Array.isArray(exclusions)
  ) {
    throw new TypeError("Exclusions must map recipient names to giver names.");
  }

  const participantNames = new Set(participants);
  const excludedGiversByRecipient = new Map();

  for (const [recipient, excludedGivers] of Object.entries(exclusions)) {
    if (!participantNames.has(recipient) || !Array.isArray(excludedGivers)) {
      throw new TypeError("Exclusions must map recipient names to giver names.");
    }

    if (excludedGivers.some((giver) => !participantNames.has(giver))) {
      throw new Error("Excluded giver names must be participants.");
    }

    excludedGiversByRecipient.set(recipient, new Set(excludedGivers));
  }

  const eligibleRecipientsByGiver = participants.map((giver) =>
    secureShuffle(
      participants.filter(
        (recipient) =>
          recipient !== giver &&
          !excludedGiversByRecipient.get(recipient)?.has(giver),
      ),
    ),
  );
  const giverByRecipient = new Map();

  function assignRecipient(giver, visitedRecipients) {
    for (const recipient of eligibleRecipientsByGiver[giver]) {
      if (visitedRecipients.has(recipient)) {
        continue;
      }

      visitedRecipients.add(recipient);
      const previousGiver = giverByRecipient.get(recipient);
      if (
        previousGiver === undefined ||
        assignRecipient(previousGiver, visitedRecipients)
      ) {
        giverByRecipient.set(recipient, giver);
        return true;
      }
    }

    return false;
  }

  for (const giver of secureShuffle(participants.map((_, index) => index))) {
    if (!assignRecipient(giver, new Set())) {
      throw new Error("No valid draw is possible with these exclusions.");
    }
  }

  return participants.map((giver, index) => ({
    giverName: giver,
    recipientName: participants.find(
      (recipient) => giverByRecipient.get(recipient) === index,
    ),
    hash: createUniqueHash(),
  }));
}
