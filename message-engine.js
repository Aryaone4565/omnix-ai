/**
 * OMNIX Central Message Engine — safety-first triage core.
 *
 * This module deliberately does NOT send messages or connect to providers.
 * Platform webhooks must call this policy before any outbound-send adapter.
 * Unknown, ambiguous, personal, or sensitive messages always require owner review.
 */

const AI_DISCLOSURE = "I'm OMNIX, an AI assistant—not the account owner.";

const REVIEW_NOTICE =
  AI_DISCLOSURE +
  " This message needs the account owner's review, so I won't reply on their behalf.";

const ROUTINE_RULES = [
  {
    pattern: /^(?:hi|hello|hey|hiya|good morning|good afternoon|good evening|howdy)[!. ]*$/i,
    reply: "Hello! I'm OMNIX, an AI assistant. The account owner may reply personally when available."
  },
  {
    pattern: /^(?:thanks|thank you|thx|ty|many thanks)[!. ]*$/i,
    reply: "You're welcome! I'm OMNIX, an AI assistant helping manage messages for this account."
  },
  {
    pattern: /^(?:who is this|who are you|are you a bot|is this an ai)[?!. ]*$/i,
    reply: "I'm OMNIX, an AI assistant—not the account owner. I can help with simple routine messages."
  }
];

// These are intentionally broad. False positives go to the owner, not to auto-reply.
const SENSITIVE_PATTERNS = [
  /\b(password|passcode|otp|one[- ]time code|verification code|login code|recovery code|api key|secret key)\b/i,
  /\b(bank|payment|pay me|send money|transfer|upi|card number|cvv|refund|loan|debt|salary|invoice)\b/i,
  /\b(address|where do you live|live at|home address|current location|location sharing|come over|pick you up)\b/i,
  /\b(medical|medicine|diagnos|hospital|therapy|therapist|mental health|depress|anxiety|panic|emergency)\b/i,
  /\b(lawyer|police|legal|court|lawsuit|arrest|blackmail|threat|harass|stalk)\b/i,
  /\b(parent|mother|father|mom|dad|family|relationship|girlfriend|boyfriend|breakup|marriage|divorce)\b/i,
  /\b(secret|private|personal|confidential|don't tell|do not tell|between us|keep this)\b/i,
  /\b(photo|picture|image|video)\b.*\b(private|personal|intimate|nude)\b/i,
  /\b(send|share|tell|promise|agree|accept|confirm|cancel|delete|block|unblock)\b.*\b(for me|on my behalf|as me|my account)\b/i
];

function cleanText(value) {
  return typeof value === "string" ? value.trim().slice(0, 5000) : "";
}

/**
 * Returns a policy decision only. It never sends a message.
 * Only exact low-risk templates are eligible for automatic replies.
 */
export function triageIncomingMessage(input = {}) {
  const text = cleanText(input.text);
  const platform = cleanText(input.platform || "unknown").toLowerCase();

  if (!text) {
    return {
      decision: "review",
      reason: "empty_or_non_text_message",
      platform,
      ownerNotificationRequired: true,
      senderNotice: REVIEW_NOTICE,
      autoReply: null
    };
  }

  if (text.length > 500) {
    return {
      decision: "review",
      reason: "message_not_in_allowlist",
      platform,
      ownerNotificationRequired: true,
      senderNotice: REVIEW_NOTICE,
      autoReply: null
    };
  }

  if (SENSITIVE_PATTERNS.some(pattern => pattern.test(text))) {
    return {
      decision: "review",
      reason: "potentially_personal_or_sensitive",
      platform,
      ownerNotificationRequired: true,
      senderNotice: REVIEW_NOTICE,
      autoReply: null
    };
  }

  const match = ROUTINE_RULES.find(rule => rule.pattern.test(text));
  if (!match) {
    return {
      decision: "review",
      reason: "not_an_explicit_low_risk_template",
      platform,
      ownerNotificationRequired: true,
      senderNotice: REVIEW_NOTICE,
      autoReply: null
    };
  }

  return {
    decision: "auto_reply_allowed",
    reason: "explicit_low_risk_template",
    platform,
    ownerNotificationRequired: false,
    senderNotice: null,
    autoReply: match.reply
  };
}
