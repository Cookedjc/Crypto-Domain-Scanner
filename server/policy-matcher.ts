import type { CbomComponent, SecurityPolicy } from "@shared/schema";

export type ComplianceStatus = "compliant" | "violation" | "needs_review";
export type MatchMethod = "oid" | "oid-fallback" | "name";
export type KeySizeSource = "metadata" | "parameter" | "oid" | "name" | "estimated" | null;

export interface PolicyMatchResult {
  matched: boolean;
  status: ComplianceStatus;
  compliant: boolean;
  needsReview: boolean;
  violations: string[];
  warnings: string[];
  matchMethod: MatchMethod;
  oid: string | null;
  resolvedAlgorithm: string;
  resolvedPrimitive: string;
  resolvedKeySize: number | null;
  keySizeSource: KeySizeSource;
  missingCryptoProperties: boolean;
  unknownPrimitive: boolean;
}

interface OidEntry {
  canonicalName: string;
  family: string;
  primitive: string;
  keySize?: number;
  isPqc?: boolean;
  isQuantumSafeSymmetric?: boolean;
}

// Well-known cryptographic OIDs (NIST, IETF, PKCS, ANSI, SEC) for OID-first matching
const OID_ALGORITHM_REGISTRY: Record<string, OidEntry> = {
  // Symmetric — AES
  "2.16.840.1.101.3.4.1.1": { canonicalName: "AES-128-ECB", family: "AES", primitive: "block-cipher", keySize: 128 },
  "2.16.840.1.101.3.4.1.2": { canonicalName: "AES-128-CBC", family: "AES", primitive: "block-cipher", keySize: 128 },
  "2.16.840.1.101.3.4.1.6": { canonicalName: "AES-128-GCM", family: "AES", primitive: "ae", keySize: 128 },
  "2.16.840.1.101.3.4.1.21": { canonicalName: "AES-192-ECB", family: "AES", primitive: "block-cipher", keySize: 192 },
  "2.16.840.1.101.3.4.1.22": { canonicalName: "AES-192-CBC", family: "AES", primitive: "block-cipher", keySize: 192 },
  "2.16.840.1.101.3.4.1.26": { canonicalName: "AES-192-GCM", family: "AES", primitive: "ae", keySize: 192 },
  "2.16.840.1.101.3.4.1.41": { canonicalName: "AES-256-ECB", family: "AES", primitive: "block-cipher", keySize: 256, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.1.42": { canonicalName: "AES-256-CBC", family: "AES", primitive: "block-cipher", keySize: 256, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.1.46": { canonicalName: "AES-256-GCM", family: "AES", primitive: "ae", keySize: 256, isQuantumSafeSymmetric: true },
  // Symmetric — Legacy / Weak
  "1.3.14.3.2.7": { canonicalName: "DES-CBC", family: "DES", primitive: "block-cipher", keySize: 56 },
  "1.2.840.113549.3.7": { canonicalName: "DES-EDE3-CBC", family: "3DES", primitive: "block-cipher", keySize: 168 },
  "1.2.840.113549.3.4": { canonicalName: "RC4", family: "RC4", primitive: "stream-cipher", keySize: 128 },
  "1.2.840.113549.3.2": { canonicalName: "RC2-CBC", family: "RC2", primitive: "block-cipher", keySize: 128 },
  "1.2.840.113549.1.9.16.3.18": { canonicalName: "ChaCha20-Poly1305", family: "CHACHA20", primitive: "ae", keySize: 256, isQuantumSafeSymmetric: true },

  // Hash functions
  "1.2.840.113549.2.5": { canonicalName: "MD5", family: "MD5", primitive: "hash", keySize: 128 },
  "1.3.14.3.2.26": { canonicalName: "SHA-1", family: "SHA-1", primitive: "hash", keySize: 160 },
  "2.16.840.1.101.3.4.2.1": { canonicalName: "SHA-256", family: "SHA-2", primitive: "hash", keySize: 256, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.2.2": { canonicalName: "SHA-384", family: "SHA-2", primitive: "hash", keySize: 384, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.2.3": { canonicalName: "SHA-512", family: "SHA-2", primitive: "hash", keySize: 512, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.2.4": { canonicalName: "SHA-224", family: "SHA-2", primitive: "hash", keySize: 224 },
  "2.16.840.1.101.3.4.2.8": { canonicalName: "SHA3-256", family: "SHA-3", primitive: "hash", keySize: 256, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.2.9": { canonicalName: "SHA3-384", family: "SHA-3", primitive: "hash", keySize: 384, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.2.10": { canonicalName: "SHA3-512", family: "SHA-3", primitive: "hash", keySize: 512, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.2.11": { canonicalName: "SHAKE128", family: "SHA-3", primitive: "xof", keySize: 128, isQuantumSafeSymmetric: true },
  "2.16.840.1.101.3.4.2.12": { canonicalName: "SHAKE256", family: "SHA-3", primitive: "xof", keySize: 256, isQuantumSafeSymmetric: true },

  // MACs & KDFs
  "1.2.840.113549.2.7": { canonicalName: "HMAC-SHA1", family: "HMAC", primitive: "mac", keySize: 160 },
  "1.2.840.113549.2.9": { canonicalName: "HMAC-SHA256", family: "HMAC", primitive: "mac", keySize: 256, isQuantumSafeSymmetric: true },
  "1.2.840.113549.2.10": { canonicalName: "HMAC-SHA384", family: "HMAC", primitive: "mac", keySize: 384, isQuantumSafeSymmetric: true },
  "1.2.840.113549.2.11": { canonicalName: "HMAC-SHA512", family: "HMAC", primitive: "mac", keySize: 512, isQuantumSafeSymmetric: true },
  "1.2.840.113549.1.5.12": { canonicalName: "PBKDF2", family: "PBKDF2", primitive: "kdf", isQuantumSafeSymmetric: true },
  "1.3.6.1.4.1.11591.4.11": { canonicalName: "scrypt", family: "SCRYPT", primitive: "kdf", isQuantumSafeSymmetric: true },

  // Classical Asymmetric — RSA, DSA, ECDSA, EdDSA, DH
  "1.2.840.113549.1.1.1": { canonicalName: "RSA", family: "RSA", primitive: "pke" },
  "1.2.840.113549.1.1.4": { canonicalName: "MD5withRSA", family: "RSA", primitive: "signature" },
  "1.2.840.113549.1.1.5": { canonicalName: "SHA1withRSA", family: "RSA", primitive: "signature" },
  "1.2.840.113549.1.1.11": { canonicalName: "SHA256withRSA", family: "RSA", primitive: "signature" },
  "1.2.840.113549.1.1.12": { canonicalName: "SHA384withRSA", family: "RSA", primitive: "signature" },
  "1.2.840.113549.1.1.13": { canonicalName: "SHA512withRSA", family: "RSA", primitive: "signature" },
  "1.2.840.113549.1.1.10": { canonicalName: "RSASSA-PSS", family: "RSA", primitive: "signature" },
  "1.2.840.10040.4.1": { canonicalName: "DSA", family: "DSA", primitive: "signature" },
  "1.2.840.10045.2.1": { canonicalName: "EC", family: "ECC", primitive: "key-agree" },
  "1.2.840.10045.4.3.2": { canonicalName: "ECDSA-SHA256", family: "ECDSA", primitive: "signature" },
  "1.2.840.10045.4.3.3": { canonicalName: "ECDSA-SHA384", family: "ECDSA", primitive: "signature" },
  "1.2.840.10045.4.3.4": { canonicalName: "ECDSA-SHA512", family: "ECDSA", primitive: "signature" },
  "1.3.101.110": { canonicalName: "X25519", family: "ECDH", primitive: "key-agree", keySize: 255 },
  "1.3.101.111": { canonicalName: "X448", family: "ECDH", primitive: "key-agree", keySize: 448 },
  "1.3.101.112": { canonicalName: "Ed25519", family: "EdDSA", primitive: "signature", keySize: 255 },
  "1.3.101.113": { canonicalName: "Ed448", family: "EdDSA", primitive: "signature", keySize: 448 },
  "1.2.840.113549.1.3.1": { canonicalName: "DH", family: "DH", primitive: "key-agree" },

  // Post-Quantum Cryptography (NIST FIPS 203, 204, 205)
  "2.16.840.1.101.3.4.4.1": { canonicalName: "ML-KEM-512", family: "ML-KEM", primitive: "kem", keySize: 512, isPqc: true },
  "2.16.840.1.101.3.4.4.2": { canonicalName: "ML-KEM-768", family: "ML-KEM", primitive: "kem", keySize: 768, isPqc: true },
  "2.16.840.1.101.3.4.4.3": { canonicalName: "ML-KEM-1024", family: "ML-KEM", primitive: "kem", keySize: 1024, isPqc: true },
  "2.16.840.1.101.3.4.3.17": { canonicalName: "ML-DSA-44", family: "ML-DSA", primitive: "signature", isPqc: true },
  "2.16.840.1.101.3.4.3.18": { canonicalName: "ML-DSA-65", family: "ML-DSA", primitive: "signature", isPqc: true },
  "2.16.840.1.101.3.4.3.19": { canonicalName: "ML-DSA-87", family: "ML-DSA", primitive: "signature", isPqc: true },
  "2.16.840.1.101.3.4.3.20": { canonicalName: "SLH-DSA-SHA2-128s", family: "SLH-DSA", primitive: "signature", keySize: 128, isPqc: true },
  "2.16.840.1.101.3.4.3.21": { canonicalName: "SLH-DSA-SHA2-128f", family: "SLH-DSA", primitive: "signature", keySize: 128, isPqc: true },
  "2.16.840.1.101.3.4.3.22": { canonicalName: "SLH-DSA-SHA2-192s", family: "SLH-DSA", primitive: "signature", keySize: 192, isPqc: true },
  "2.16.840.1.101.3.4.3.23": { canonicalName: "SLH-DSA-SHA2-192f", family: "SLH-DSA", primitive: "signature", keySize: 192, isPqc: true },
  "2.16.840.1.101.3.4.3.24": { canonicalName: "SLH-DSA-SHA2-256s", family: "SLH-DSA", primitive: "signature", keySize: 256, isPqc: true },
  "2.16.840.1.101.3.4.3.25": { canonicalName: "SLH-DSA-SHA2-256f", family: "SLH-DSA", primitive: "signature", keySize: 256, isPqc: true },
};

const CURVE_KEY_SIZES: Record<string, number> = {
  "P-192": 192,
  "SECP192R1": 192,
  "P-224": 224,
  "SECP224R1": 224,
  "P-256": 256,
  "SECP256R1": 256,
  "PRIME256V1": 256,
  "SECP256K1": 256,
  "P-384": 384,
  "SECP384R1": 384,
  "P-521": 521,
  "SECP521R1": 521,
  "X25519": 255,
  "ED25519": 255,
  "CURVE25519": 255,
  "X448": 448,
  "ED448": 448,
  "CURVE448": 448,
};

// Normalize common aliases to canonical tokens so policy allowed/prohibited checks are consistent
function normalizeAlgorithmName(raw: string): string {
  const upper = raw.trim().toUpperCase();
  if (!upper) return "";
  if (/\b(DES-?EDE3|TRIPLE-?DES|3DES)\b/.test(upper)) return "3DES";
  if (/\b(ARCFOUR|RC4)\b/.test(upper)) return "RC4";
  if (/\b(CRYSTALS-?KYBER|KYBER|ML-?KEM)\b/.test(upper)) return upper.replace(/CRYSTALS-?KYBER|KYBER|MLKEM/g, "ML-KEM");
  if (/\b(CRYSTALS-?DILITHIUM|DILITHIUM|ML-?DSA)\b/.test(upper)) return upper.replace(/CRYSTALS-?DILITHIUM|DILITHIUM|MLDSA/g, "ML-DSA");
  if (/\b(SPHINCS\+?|SLH-?DSA)\b/.test(upper)) return upper.replace(/SPHINCS\+?|SLHDSA/g, "SLH-DSA");
  if (/\b(FALCON|FN-?DSA)\b/.test(upper)) return upper.replace(/FALCON|FNDSA/g, "FN-DSA");
  if (/\bRIJNDAEL\b/.test(upper)) return upper.replace(/RIJNDAEL/g, "AES");
  return upper;
}

function inferPrimitiveFromName(nameUpper: string): string | null {
  if (/\b(ML-?KEM|KYBER)\b/.test(nameUpper)) return "kem";
  if (/\b(ML-?DSA|DILITHIUM|SLH-?DSA|SPHINCS|FN-?DSA|FALCON|XMSS|LMS|ECDSA|ED25519|ED448|EDDSA|RSASSA|DSA|WITHRSA)\b/.test(nameUpper)) return "signature";
  if (/\b(AES|DES|3DES|RC2|BLOWFISH|CAMELLIA|TWOFISH)\b/.test(nameUpper)) {
    return /\b(GCM|CCM|EAX|OCB)\b/.test(nameUpper) ? "ae" : "block-cipher";
  }
  if (/\b(CHACHA20-?POLY1305)\b/.test(nameUpper)) return "ae";
  if (/\b(CHACHA20|RC4|ARCFOUR|SALSA20)\b/.test(nameUpper)) return "stream-cipher";
  if (/\b(SHA-?1|SHA-?2|SHA-?224|SHA-?256|SHA-?384|SHA-?512|SHA3|MD5|MD4|BLAKE2|BLAKE3|RIPEMD|WHIRLPOOL)\b/.test(nameUpper)) return "hash";
  if (/\b(SHAKE128|SHAKE256)\b/.test(nameUpper)) return "xof";
  if (/\b(HMAC|CMAC|GMAC|POLY1305)\b/.test(nameUpper)) return "mac";
  if (/\b(PBKDF2|HKDF|SCRYPT|BCRYPT|ARGON2)\b/.test(nameUpper)) return "kdf";
  if (/\b(ECDH|ECDHE|X25519|X448|DIFFIE-?HELLMAN|DHE?)\b/.test(nameUpper)) return "key-agree";
  if (/\bRSA\b/.test(nameUpper)) return "pke";
  return null;
}

function extractKeySize(
  component: CbomComponent,
  oidEntry: OidEntry | undefined,
  rawCryptoProps: Record<string, any> | null
): { size: number | null; source: KeySizeSource } {
  // 1. Explicit size in raw CycloneDX cryptoProperties
  const explicitSize =
    rawCryptoProps?.relatedCryptoMaterialProperties?.size ??
    rawCryptoProps?.algorithmProperties?.keySize ??
    rawCryptoProps?.certificateProperties?.keySize;
  if (typeof explicitSize === "number" && explicitSize > 0) {
    return { size: explicitSize, source: "metadata" };
  }

  // 2. Parameter set identifier or curve
  const paramStr = (component.parameterSetIdentifier || "").trim();
  if (/^\d{2,5}$/.test(paramStr)) {
    const parsed = parseInt(paramStr, 10);
    if (parsed >= 40 && parsed <= 16384) {
      return { size: parsed, source: "parameter" };
    }
  }
  const curveUpper = (component.curve || "").trim().toUpperCase();
  if (curveUpper && CURVE_KEY_SIZES[curveUpper]) {
    return { size: CURVE_KEY_SIZES[curveUpper], source: "parameter" };
  }

  // 3. Known OID key size
  if (oidEntry?.keySize) {
    return { size: oidEntry.keySize, source: "oid" };
  }

  // 4. Parse bit length from algorithm name (e.g., RSA-2048, AES-128-GCM, SHA-256)
  const nameUpper = (component.name || "").toUpperCase();
  for (const [curveKey, bits] of Object.entries(CURVE_KEY_SIZES)) {
    if (nameUpper.includes(curveKey)) {
      return { size: bits, source: "name" };
    }
  }
  const sizeMatch = nameUpper.match(/(?:RSA|AES|DSA|DH|RC2|RC4|SHA-?|SHA3-?|SHAKE|BLAKE2[BS]?-?|ML-?KEM-?|SLH-?DSA[^0-9]*)[-_]?(\d{3,4})\b/);
  if (sizeMatch) {
    const parsed = parseInt(sizeMatch[1], 10);
    if (parsed >= 112 && parsed <= 16384) {
      return { size: parsed, source: "name" };
    }
  }

  // 5. Fallback estimate from NIST Quantum Security Level
  if (component.nistQuantumSecurityLevel !== null && component.nistQuantumSecurityLevel !== undefined) {
    return { size: component.nistQuantumSecurityLevel * 64, source: "estimated" };
  }

  return { size: null, source: null };
}

function algorithmTokenMatches(candidateNames: string[], policyAlg: string): boolean {
  const normPolicy = normalizeAlgorithmName(policyAlg);
  if (!normPolicy) return false;
  return candidateNames.some((c) => {
    const normCand = normalizeAlgorithmName(c);
    if (!normCand) return false;
    return normCand === normPolicy || normCand.includes(normPolicy);
  });
}

const ASSET_CATEGORY_KEYWORDS: Record<string, string[]> = {
  mobile_devices: ["mobile", "android", "ios", "device"],
  removable_media: ["usb", "removable", "portable", "external"],
  servers_storage: ["server", "storage", "database", "algorithm", "library", "certificate", "related-crypto-material"],
  email: ["email", "smtp", "imap", "mail", "s/mime"],
  wireless_networks: ["wireless", "wifi", "wpa", "wep", "802.11"],
  data_in_transit: ["tls", "ssl", "transport", "vpn", "ipsec", "https", "algorithm", "protocol", "certificate", "service"],
  backup_media: ["backup", "archive", "tape"],
  databases: ["database", "db", "sql", "nosql", "algorithm"],
  cloud_services: ["cloud", "saas", "paas", "iaas", "service"],
  iot_devices: ["iot", "sensor", "embedded", "scada"],
  custom: [],
};

export function matchComponentToPolicy(
  component: CbomComponent,
  policy: SecurityPolicy
): PolicyMatchResult {
  const rawObj = (component.rawData && typeof component.rawData === "object")
    ? (component.rawData as Record<string, any>)
    : null;
  const rawCryptoProps = (rawObj?.cryptoProperties && typeof rawObj.cryptoProperties === "object")
    ? (rawObj.cryptoProperties as Record<string, any>)
    : null;

  const compName = component.name || "Unknown";
  const compNameUpper = compName.toUpperCase();
  const compType = (component.componentType || "").toLowerCase();

  // Check category relevance
  const categoryKeywords = ASSET_CATEGORY_KEYWORDS[policy.assetCategory] || [];
  const isRelevant = categoryKeywords.length === 0 || categoryKeywords.some((kw) =>
    compName.toLowerCase().includes(kw) || compType.includes(kw)
  );

  // Extract OID (DB column first, then rawData.cryptoProperties.oid)
  const oid = (component.oid || rawCryptoProps?.oid || "").trim() || null;
  const oidEntry = oid ? OID_ALGORITHM_REGISTRY[oid] : undefined;

  let matchMethod: MatchMethod;
  if (oidEntry) {
    matchMethod = "oid";
  } else if (oid) {
    matchMethod = "oid-fallback";
  } else {
    matchMethod = "name";
  }

  const resolvedAlgorithm = oidEntry
    ? oidEntry.canonicalName
    : normalizeAlgorithmName(compName) || compName;

  // Detect missing cryptoProperties (aligned with CBOMkit #397 / #400)
  const hasAnyCryptoMetadata = Boolean(
    rawCryptoProps ||
    oid ||
    component.primitiveType ||
    component.algorithmMode ||
    component.parameterSetIdentifier ||
    component.curve ||
    component.nistQuantumSecurityLevel !== null
  );
  const missingCryptoProperties = !hasAnyCryptoMetadata;

  // Resolve primitive (aligned with CBOMkit #398: report "Unknown" when absent)
  const rawPrimitive = (component.primitiveType || rawCryptoProps?.algorithmProperties?.primitive || "").trim();
  const inferredPrimitive = oidEntry?.primitive || inferPrimitiveFromName(compNameUpper);
  const resolvedPrimitive =
    rawPrimitive && rawPrimitive.toLowerCase() !== "unknown"
      ? rawPrimitive
      : inferredPrimitive || "Unknown";
  const unknownPrimitive = resolvedPrimitive === "Unknown";

  const { size: resolvedKeySize, source: keySizeSource } = extractKeySize(component, oidEntry, rawCryptoProps);

  if (!isRelevant) {
    return {
      matched: false,
      status: "compliant",
      compliant: true,
      needsReview: false,
      violations: [],
      warnings: [],
      matchMethod,
      oid,
      resolvedAlgorithm,
      resolvedPrimitive,
      resolvedKeySize,
      keySizeSource,
      missingCryptoProperties,
      unknownPrimitive,
    };
  }

  const violations: string[] = [];
  const warnings: string[] = [];

  // Flag missing metadata / unknown primitive as review warnings so assets do not silently pass
  if (missingCryptoProperties) {
    warnings.push(
      `Missing cryptoProperties metadata on "${compName}" — cryptographic attributes could not be fully verified`
    );
  }
  if (unknownPrimitive && (compType === "algorithm" || compType === "cryptographic-asset" || !compType)) {
    warnings.push(
      `Algorithm primitive is Unknown for "${compName}"${oid ? ` (OID ${oid})` : ""} — verify algorithm classification`
    );
  }
  if (matchMethod === "oid-fallback") {
    warnings.push(
      `OID "${oid}" is not in the built-in registry — evaluated using algorithm name fallback ("${resolvedAlgorithm}")`
    );
  }

  // Candidate identifiers for policy matching (canonical OID name, family, raw name)
  const candidateNames = [compName, resolvedAlgorithm];
  if (oidEntry?.family) candidateNames.push(oidEntry.family);
  if (component.algorithmMode) candidateNames.push(component.algorithmMode);

  const isAlgorithmLike =
    compType === "algorithm" ||
    compType === "cryptographic-asset" ||
    Boolean(oidEntry) ||
    Boolean(inferredPrimitive);

  // 1. Allowed algorithms check
  if (policy.allowedAlgorithms && policy.allowedAlgorithms.length > 0 && isAlgorithmLike) {
    const allowed = policy.allowedAlgorithms.some((alg) => algorithmTokenMatches(candidateNames, alg));
    if (!allowed) {
      const via = matchMethod === "oid" ? ` (resolved via OID ${oid} as ${resolvedAlgorithm})` : "";
      violations.push(
        `Algorithm "${compName}"${via} is not in the allowed list: ${policy.allowedAlgorithms.join(", ")}`
      );
    }
  }

  // 2. Prohibited algorithms check (applies across all matched asset types)
  if (policy.prohibitedAlgorithms && policy.prohibitedAlgorithms.length > 0) {
    const prohibited = policy.prohibitedAlgorithms.find((alg) => algorithmTokenMatches(candidateNames, alg));
    if (prohibited) {
      const via = matchMethod === "oid" ? ` (resolved via OID ${oid} as ${resolvedAlgorithm})` : "";
      violations.push(
        `Algorithm "${compName}"${via} matches prohibited algorithm: ${prohibited}`
      );
    }
  }

  // 3. Minimum key size check (prefers real key size over NIST level estimate)
  if (policy.minimumKeySize) {
    if (resolvedKeySize !== null) {
      if (resolvedKeySize < policy.minimumKeySize) {
        const sourceLabel =
          keySizeSource === "estimated"
            ? `estimated from NIST Level ${component.nistQuantumSecurityLevel}`
            : `from ${keySizeSource}`;
        violations.push(
          `Key size ${resolvedKeySize}-bit (${sourceLabel}) is below minimum ${policy.minimumKeySize}-bit`
        );
      }
    } else if (isAlgorithmLike && resolvedPrimitive !== "hash") {
      warnings.push(
        `Key size is unavailable for "${compName}" — cannot verify minimum ${policy.minimumKeySize}-bit requirement`
      );
    }
  }

  // 4. Minimum NIST Quantum Security Level check
  if (policy.minimumNistLevel && policy.minimumNistLevel > 0 && isAlgorithmLike) {
    if (component.nistQuantumSecurityLevel === null || component.nistQuantumSecurityLevel === undefined) {
      warnings.push(
        `NIST Quantum Security Level is not set for "${compName}" — cannot verify minimum Level ${policy.minimumNistLevel}`
      );
    } else if (component.nistQuantumSecurityLevel < policy.minimumNistLevel) {
      violations.push(
        `NIST Quantum Security Level ${component.nistQuantumSecurityLevel} is below required minimum Level ${policy.minimumNistLevel}`
      );
    }
  }

  // 5. Post-quantum cryptography requirement check
  if (policy.pqcRequired && isAlgorithmLike) {
    const pqcTokens = ["ML-KEM", "KYBER", "ML-DSA", "DILITHIUM", "SPHINCS", "SLH-DSA", "FALCON", "FN-DSA", "XMSS", "LMS"];
    const symmetricTokens = ["AES", "SHA", "HMAC", "CHACHA", "BLAKE", "PBKDF2", "HKDF", "SCRYPT", "ARGON2"];

    const isPqc = Boolean(oidEntry?.isPqc) || pqcTokens.some((alg) => algorithmTokenMatches(candidateNames, alg));
    const isSymmetric = Boolean(oidEntry?.isQuantumSafeSymmetric) || symmetricTokens.some((alg) => algorithmTokenMatches(candidateNames, alg));

    if (!isPqc && !isSymmetric) {
      violations.push(
        `Post-quantum cryptography is required but "${compName}" (${resolvedAlgorithm}) is not a PQC algorithm`
      );
    }
  }

  const status: ComplianceStatus =
    violations.length > 0
      ? "violation"
      : warnings.length > 0
        ? "needs_review"
        : "compliant";

  return {
    matched: true,
    status,
    compliant: status === "compliant",
    needsReview: status === "needs_review",
    violations,
    warnings,
    matchMethod,
    oid,
    resolvedAlgorithm,
    resolvedPrimitive,
    resolvedKeySize,
    keySizeSource,
    missingCryptoProperties,
    unknownPrimitive,
  };
}
