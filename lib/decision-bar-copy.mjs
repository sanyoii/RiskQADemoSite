// Plain-language copy for the shared release-decision bar.
// Sentences are built from status counts, approval expiry, run results, and exit criteria.

const STATUS_ORDER = ["blocked", "hold", "at-risk", "unknown", "ready"];

const EN_STATE = {
  hold: "on Hold",
  ready: "Ready",
  blocked: "Blocked",
  "at-risk": "at risk",
  unknown: "Unknown",
};

const ZH_STATE = {
  hold: "暫緩核准",
  ready: "已就緒",
  blocked: "受阻",
  "at-risk": "有風險",
  unknown: "狀態未知",
};

export const LAMP_LEGEND = {
  hold: {
    tone: "warning",
    en: "Hold",
    zh: "暫緩",
    explanation: { en: "Hold: not approved for release.", zh: "暫緩：目前不核准發布。" },
  },
  ready: {
    tone: "good",
    en: "Ready",
    zh: "就緒",
    explanation: { en: "Ready: approved for release.", zh: "就緒：目前核准發布。" },
  },
  "at-risk": {
    tone: "warning",
    en: "At risk",
    zh: "有風險",
    explanation: { en: "At risk: risk remains, so this is not an approval.", zh: "有風險：還有未處理的風險，先不要當成已核准。" },
  },
  blocked: {
    tone: "bad",
    en: "Blocked",
    zh: "受阻",
    explanation: { en: "Blocked: a recorded problem stops the release.", zh: "受阻：已記錄的問題擋住發布。" },
  },
  unknown: {
    tone: "unknown",
    en: "Unknown",
    zh: "未知",
    explanation: { en: "Unknown: the evidence is not enough to decide on release.", zh: "未知：證據還不足以判斷能不能發布。" },
  },
};

const STATUS_LEAD = {
  hold: { en: "Approval on hold", zh: "暫緩核准" },
  ready: { en: "Recorded as ready", zh: "紀錄為就緒" },
  blocked: { en: "Release is blocked", zh: "發布受阻" },
  "at-risk": { en: "Release is at risk", zh: "發布有風險" },
  unknown: { en: "Release status is unknown", zh: "發布狀態未知" },
};

const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const APPROVAL_CRITERION = "EC-4";
// decision-policy marks EC-3 unknown for one reason only: the matrix was not checked line by line.
const NOT_CHECKED_CRITERION = "EC-3";

export function taipeiParts(iso) {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type) => parts.find((part) => part.type === type)?.value ?? "";
  const day = `${read("year")}-${read("month")}-${read("day")}`;
  const time = `${read("hour")}:${read("minute")}`;
  const stamp = `${day} ${time}`;
  const monthName = EN_MONTHS[Number(read("month")) - 1] ?? "";
  return {
    day,
    time,
    month: day.slice(0, 7),
    dayEn: `${monthName.slice(0, 3)} ${Number(read("day"))}, ${read("year")}`,
    monthEn: `${monthName} ${read("year")}`,
    en: `${stamp} (Taipei time)`,
    zh: `${stamp}（台北時間）`,
  };
}

export function readApprovalExpired(decision, risks) {
  // The recorded validity decides. Reasons and risk ids are only read for records without it.
  const recorded = decision?.approvalValidity?.expired;
  if (typeof recorded === "boolean") return recorded;
  if ((decision?.reasons ?? []).some((reason) => reason.code === "APPROVAL_EXPIRED")) return true;
  return (risks ?? []).some((risk) => typeof risk?.id === "string" && risk.id.includes("approval-expired") && risk.resolved !== true);
}

export function openHighRisks(risks) {
  return (risks ?? []).filter((risk) => risk && (risk.riskLevel === "high" || risk.severity === "S1") && risk.resolved !== true);
}

// Every project passed its last checks, was approved as Ready, and is on Hold now only because that approval expired:
// any open high risk tied to another exit criterion is a second cause, so the expiry wording is withdrawn.
function passedThenExpired(repos) {
  return repos.length > 0 && repos.every((repo) => repo.status === "hold"
    && repo.approvalExpired === true
    && repo.historicalStatus === "ready"
    && repo.latestChecksTotal > 0
    && repo.latestChecksPassed === repo.latestChecksTotal
    && (repo.openHighRisks ?? []).every((risk) => risk.relatedExitCriterion === APPROVAL_CRITERION));
}

function sharedApprovalMonth(repos) {
  const stamps = repos.map((repo) => taipeiParts(repo.decidedAt));
  const months = new Set(stamps.map((stamp) => stamp?.month ?? ""));
  if (months.size !== 1 || months.has("")) return null;
  return { en: stamps[0].monthEn, zh: stamps[0].month };
}

function expiredApprovalVerdict(count) {
  const en = count === 1
    ? "The project is currently on hold because its approval expired."
    : `${count === 2 ? "Both" : `All ${count}`} projects are currently on hold because their approvals expired.`;
  const subject = count === 1 ? "這個專案" : `${count === 2 ? "兩" : `${count} `}個專案皆`;
  return { en, zh: `${subject}因核准過期目前暫緩。` };
}

function enSubject(count) {
  if (count === 1) return "The project";
  if (count === 2) return "Both projects";
  return `All ${count} projects`;
}

function zhCount(count) {
  return count === 1 ? "目前 1 個專案" : `目前 ${count} 個專案都`;
}

function sameStatusVerdict(repos, status) {
  const count = repos.length;
  const be = count === 1 ? "is" : "are";
  const subject = enSubject(count);
  const state = EN_STATE[status] ?? EN_STATE.unknown;
  const zhState = ZH_STATE[status] ?? ZH_STATE.unknown;
  if (status === "hold") {
    return { en: `${subject} ${be} on Hold: approval is paused.`, zh: `${zhCount(count)}暫緩核准。` };
  }
  return {
    en: `${subject} ${be} ${state}.`,
    zh: `${zhCount(count)}${zhState}。`,
  };
}

function mixedVerdict(repos) {
  const counts = new Map();
  for (const repo of repos) counts.set(repo.status, (counts.get(repo.status) ?? 0) + 1);
  const statuses = STATUS_ORDER.filter((status) => counts.has(status));
  const enParts = statuses.map((status) => {
    const count = counts.get(status);
    const noun = count === 1 ? "project is" : "projects are";
    return `${count} ${noun} ${EN_STATE[status] ?? EN_STATE.unknown}`;
  });
  const zhParts = statuses.map((status) => `${counts.get(status)} 個專案${ZH_STATE[status] ?? ZH_STATE.unknown}`);
  const en = enParts.length === 1
    ? `${enParts[0]}.`
    : `${enParts.slice(0, -1).join(", ")} and ${enParts.at(-1)}.`;
  return {
    en: en.charAt(0).toUpperCase() + en.slice(1),
    zh: `目前 ${zhParts.join("、")}。`,
  };
}

export function decisionVerdict(repos) {
  if (!repos.length) {
    return { en: "No projects have a release decision.", zh: "目前沒有專案的發布決策。" };
  }
  if (passedThenExpired(repos)) return expiredApprovalVerdict(repos.length);
  const statuses = new Set(repos.map((repo) => repo.status));
  if (statuses.size === 1) return sameStatusVerdict(repos, repos[0].status);
  return mixedVerdict(repos);
}

export function passedAtApprovalLine(repos) {
  if (!passedThenExpired(repos) || !repos.every((repo) => repo.archived === true)) return null;
  return {
    en: `All tests had passed when ${repos.length === 1 ? "it was" : "they were"} approved.`,
    zh: "核准時的測試全數通過。",
  };
}

// Column headings after "Project". The middle one carries the time zone and only says "expired" when every approval has.
export function timelineHeadings(repos) {
  const expired = repos.length > 0 && repos.every((repo) => repo.approvalExpired === true);
  return [
    { en: "Tested and approved", zh: "測試與核准" },
    { en: `${expired ? "Approval expired" : "Approval expires"} (UTC+8)`, zh: "核准到期（台北時間）" },
    { en: "Now", zh: "現在" },
  ];
}

export function timelineCells(repo) {
  const decided = taipeiParts(repo.decidedAt);
  const expires = taipeiParts(repo.expiresAt);
  return {
    decidedDay: decided ? { en: decided.dayEn, zh: decided.day } : null,
    checks: repo.latestChecksTotal > 0
      ? { en: `${repo.latestChecksPassed}/${repo.latestChecksTotal} passed`, zh: `${repo.latestChecksPassed}/${repo.latestChecksTotal} 通過` }
      : null,
    // A past Ready is not restated while the current record cannot be trusted or is blocked.
    approved: repo.historicalStatus === "ready" && repo.status !== "unknown" && repo.status !== "blocked",
    expiry: expires ? { en: `${expires.dayEn}, ${expires.time}`, zh: `${expires.day} ${expires.time}` } : null,
  };
}

function lowerFirst(text) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function exitCriteriaLine(repos) {
  const rows = repos.flatMap((repo) => repo.exitCriteria ?? []);
  const count = (result) => rows.filter((row) => row.result === result).length;
  const expiryOnly = passedThenExpired(repos) && count("not-met") > 0;
  if (!expiryOnly) {
    return {
      en: `${count("not-met")} not met, ${count("unknown")} not verified, ${count("met")} met. Counts come from each repository's exit criteria.`,
      zh: `未滿足 ${count("not-met")}、待確認 ${count("unknown")}、已滿足 ${count("met")}。數字由各 repo 的結束條件計算。`,
    };
  }
  const cause = { en: "Every unmet exit criterion is caused by the expired approval.", zh: "未滿足的結束條件都是核准過期造成的。" };
  const unknown = [...new Map(rows.filter((row) => row.result === "unknown").map((row) => [row.id, row])).values()];
  if (!unknown.length) return cause;
  const en = unknown.map((row) => row.title.en);
  const zh = unknown.map((row) => row.title.zh);
  if (unknown.length === 1 && unknown[0].id === NOT_CHECKED_CRITERION) {
    return {
      en: `${cause.en} The ${lowerFirst(en[0])} was not checked line by line, so it is marked not verified.`,
      zh: `${cause.zh}${zh[0]}當時沒有逐條核對，標為待確認。`,
    };
  }
  return {
    en: `${cause.en} Also not verified: ${en.join(", ")}.`,
    zh: `${cause.zh}另有 ${unknown.length} 項待確認：${zh.join("、")}。`,
  };
}

export function selfReviewLine(repos) {
  const owners = new Set(repos.map((repo) => repo.decisionOwner));
  if (!repos.length || owners.size !== 1 || !repos.every((repo) => repo.selfReview)) return null;
  return { en: "This is a solo project, so I do both the approval and the review myself.", zh: "因為是一人專案，核准與覆核都自己執行。" };
}

export function archivedRecordLine(repos) {
  if (!repos.length || !repos.every((repo) => repo.archived === true)) return null;
  const count = repos.length;
  const month = sharedApprovalMonth(repos);
  const zhSubject = count === 1 ? "這筆" : count === 2 ? "這兩筆" : `這 ${count} 筆`;
  return {
    en: `${count === 1 ? "This is an archived record" : "These are archived records"}${month ? ` from ${month.en}` : ""} and will not be updated.`,
    zh: `${zhSubject}是${month ? ` ${month.zh} 的` : ""}封存紀錄，不再更新。`,
  };
}

export function projectStatusLine({ status, approvalExpired, expiresEn, expiresZh }) {
  const lead = STATUS_LEAD[status] ?? STATUS_LEAD.unknown;
  const dated = Boolean(expiresEn && expiresZh);
  if (approvalExpired && dated && status === "hold") {
    return {
      en: `Approval on hold; the approval expired on ${expiresEn}.`,
      zh: `暫緩核准；核准已於 ${expiresZh}到期。`,
    };
  }
  if (approvalExpired && dated) {
    return {
      en: `${lead.en}; the approval expired on ${expiresEn}.`,
      zh: `${lead.zh}；核准已於 ${expiresZh}到期。`,
    };
  }
  if (approvalExpired) {
    return { en: `${lead.en}; the approval has expired.`, zh: `${lead.zh}；核准已到期。` };
  }
  if (status === "hold" && dated) {
    return { en: `Approval on hold until ${expiresEn}.`, zh: `暫緩核准；核准至 ${expiresZh}。` };
  }
  if (status === "ready" && dated) {
    return { en: `Approved for release until ${expiresEn}.`, zh: `已核准發布，效期至 ${expiresZh}。` };
  }
  return { en: `${lead.en}.`, zh: `${lead.zh}。` };
}

export function lampLegends(repos) {
  const present = new Set(repos.map((repo) => repo.status));
  return STATUS_ORDER.filter((status) => present.has(status) && LAMP_LEGEND[status]).map((status) => ({
    status,
    ...LAMP_LEGEND[status],
  }));
}

export function pinnedSnapshotLine(repos) {
  const shas = repos.map((repo) => repo.shortSha).filter(Boolean);
  const days = repos.map((repo) => taipeiParts(repo.decidedAt)?.day).filter(Boolean).sort();
  const day = days.at(-1) ?? "";
  const selfReview = repos.length > 0 && repos.every((repo) => repo.selfReview);
  const expired = repos.length > 0 && repos.every((repo) => repo.approvalExpired);
  const notGo = repos.length > 0 && repos.every((repo) => repo.status !== "ready");
  let qualifier = { en: "recorded snapshot", zh: "已記錄的快照" };
  if (selfReview && expired && notGo) qualifier = { en: "expired self-review, not a current Go", zh: "自審已過期，不是目前的 Go" };
  else if (expired && notGo) qualifier = { en: "approval expired, not a current Go", zh: "核准已過期，不是目前的 Go" };
  else if (selfReview) qualifier = { en: "self-review, not an independent sign-off", zh: "自我審查，不是獨立簽核" };
  return {
    en: `Pinned snapshot: ${day} · Tested version${shas.length === 1 ? "" : "s"} (commit SHA): ${shas.join(" & ")} · ${qualifier.en}`,
    zh: `鎖定快照：${day} · 受測版本（commit SHA）：${shas.join(" 與 ")} · ${qualifier.zh}`,
  };
}
