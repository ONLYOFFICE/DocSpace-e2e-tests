export const encryptedRoomsTexts = {
  noKeyTitle: "Encrypt your most sensitive files",
  noRoomsTitle: "No encrypted rooms here yet",
  // Shown instead of key setup or room creation to those who cannot create
  // rooms: users and guests
  invitedOnly: "Encrypted rooms you are invited to will appear here.",
  roomType: "Encrypted Room",
  keyLocked: "Key locked",
  keyUnlocked: "Key unlocked",
  incorrectPassphrase: "Incorrect passphrase",
  sharedLinkTitle: "Shared link",
  revokeWarning:
    "Anything already opened or downloaded through it stays with the people who opened it.",
  notInvited: (name: string) =>
    `Not invited: ${name}. They have not set up encryption keys yet.`,
} as const;

export const encryptedRoomsToasts = {
  keyCreated: "Encryption key generated successfully",
  keyLocked: "Encryption locked",
  usersInvited: "Users invited",
  fileLinkCopied: "The link will expire in 7 days",
  passwordLinkCopied: "Password access enabled",
  linkRemoved: "Link removed",
} as const;

// Passphrases checked on the stand: the first is rated Weak and blocks the
// setup, the others are Strong
export const passphrases = {
  weak: "Test-Passphrase-2026!",
  owner: "quartz-lantern-mosaic-velvet-93",
  member: "harbor-cobalt-tundra-sprocket-71",
} as const;

export const RECOVERY_PHRASE_WORDS = 24;

// Signature at the start of a file encrypted on the client
export const ENCRYPTED_FILE_SIGNATURE = "DSE3";
