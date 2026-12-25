export const LOADER_LOG_RESULTS = [
  "OK",
  "INVALID_KEY",
  "WRONG_TYPE",
  "SCRIPT_MISMATCH",
  "KEY_EXPIRED",
  "KEY_BANNED",
  "MISSING_KEY",
  "MISSING_HWID",
  "HWID_MISMATCH",
  "SCRIPT_DISABLED",
  "SCRIPT_NOT_READY",
  "NOT_FOUND",
  "RATE_LIMITED",
] as const;

export type LoaderLogResult = (typeof LOADER_LOG_RESULTS)[number];

export function isLoaderLogResult(value: string): value is LoaderLogResult {
  return (LOADER_LOG_RESULTS as readonly string[]).includes(value);
}

export type LoaderLogBadgeVariant =
  | "neutral"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "orange";

export const LOADER_LOG_RESULT_META: Record<
  LoaderLogResult,
  { label: string; variant: LoaderLogBadgeVariant }
> = {
  OK: { label: "สำเร็จ", variant: "success" },
  INVALID_KEY: { label: "คีย์ไม่ถูกต้อง", variant: "danger" },
  WRONG_TYPE: { label: "ประเภทคีย์ผิด", variant: "warning" },
  SCRIPT_MISMATCH: { label: "คีย์ผิดเกม", variant: "danger" },
  KEY_EXPIRED: { label: "คีย์หมดอายุ", variant: "warning" },
  KEY_BANNED: { label: "คีย์ถูกแบน", variant: "danger" },
  MISSING_KEY: { label: "ไม่พบคีย์", variant: "warning" },
  MISSING_HWID: { label: "ไม่พบ HWID", variant: "warning" },
  HWID_MISMATCH: { label: "HWID ไม่ตรง", variant: "danger" },
  SCRIPT_DISABLED: { label: "สคริปต์ปิดอยู่", variant: "neutral" },
  SCRIPT_NOT_READY: { label: "ยังไม่ Sync", variant: "neutral" },
  NOT_FOUND: { label: "ไม่พบสคริปต์", variant: "neutral" },
  RATE_LIMITED: { label: "ถี่เกินไป", variant: "orange" },
};

export type LoaderLogDTO = {
  id: string;
  scriptId: string | null;
  scriptSlug: string;
  scriptName: string | null;
  licenseKeyId: string | null;
  keyMasked: string | null;
  hwid: string | null;
  userAgent: string | null;
  result: LoaderLogResult;
  message: string | null;
  durationMs: number;
  createdAt: string;
};

export type LoaderOverviewScriptDTO = {
  id: string;
  slug: string;
  name: string;
  version: string;
  isActive: boolean;
  loadCount: number;
  loads24h: number;
  failed24h: number;
  onlineCount: number;
  rawSize: number;
  gzipSize: number;
  lastSyncedAt: string | null;
};

export type LoaderOverviewDTO = {
  totalScripts: number;
  activeScripts: number;
  totalLoads: number;
  loads24h: number;
  failed24h: number;
  uniqueHwids24h: number;
  activeScriptKeys: number;
  onlineAccounts: number;
  scripts: LoaderOverviewScriptDTO[];
  failureBreakdown: Array<{ result: LoaderLogResult; count: number }>;
};

export function maskLicenseKey(rawKey: string | null | undefined): string | null {
  if (!rawKey) return null;
  const trimmed = rawKey.trim();
  if (!trimmed) return null;
  if (trimmed.length <= 6) {
    return `${trimmed.slice(0, 1)}****${trimmed.slice(-1)}`;
  }
  const parts = trimmed.split("-");
  if (parts.length >= 3) {
    const first = parts[0].slice(0, 6);
    const last = parts[parts.length - 1];
    return `${first}-****-${last}`;
  }
  return `${trimmed.slice(0, 3)}****${trimmed.slice(-4)}`;
}

export function normalizeBaseUrl(rawOrigin: string): string {
  return rawOrigin.trim().replace(/\/+$/, "");
}

export function buildLoadstringSnippet(origin: string, slug: string): string {
  const base = normalizeBaseUrl(origin);
  const safeSlug = encodeURIComponent(slug.trim());
  return `key=""\nloadstring(game:HttpGet("${base}/api/v1/public/loader/${safeSlug}"))()`;
}

export function buildBootstrapLua(
  loadUrl: string,
  slug: string,
  heartbeatUrl?: string
): string {
  const safeUrl = loadUrl.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const safeSlug = slug.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const safeHeartbeatUrl = (heartbeatUrl ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"');

  return `-- Summer Hub Loader (${safeSlug})
local env = (type(getgenv) == "function" and getgenv()) or _G
local userKey = (env and env.key) or key or (_G and _G.key) or ""
if type(userKey) ~= "string" then userKey = tostring(userKey or "") end
userKey = userKey:match("^%s*(.-)%s*$") or ""

if userKey == "" then
	warn("[Summer] กรุณากำหนด key='...' ก่อนรันคำสั่งโหลด")
	return
end

local function getHwid()
	if type(gethwid) == "function" then
		local ok, id = pcall(gethwid)
		if ok and type(id) == "string" and id ~= "" then
			return id
		end
	end
	local ok, id = pcall(function()
		return game:GetService("RbxAnalyticsService"):GetClientId()
	end)
	if ok and type(id) == "string" and id ~= "" then
		return id
	end
	return ""
end

local function getRobloxUserId()
	local ok, id = pcall(function()
		local Players = game:GetService("Players")
		local lp = Players.LocalPlayer
		if lp and lp.UserId then
			return tostring(lp.UserId)
		end
		return ""
	end)
	return (ok and type(id) == "string") and id or ""
end

local requestFn = request or http_request or (syn and syn.request) or (http and http.request)
if type(requestFn) ~= "function" then
	warn("[Summer] executor นี้ไม่รองรับ HTTP request")
	return
end

local HttpService = game:GetService("HttpService")
local hwid = getHwid()
local robloxUserId = getRobloxUserId()
local sessionId = HttpService:GenerateGUID(false)

local payload = HttpService:JSONEncode({
	slug = "${safeSlug}",
	key = userKey,
	hwid = hwid,
	sessionId = sessionId,
	robloxUserId = robloxUserId,
})

local ok, res = pcall(requestFn, {
	Url = "${safeUrl}",
	Method = "POST",
	Headers = {
		["Content-Type"] = "application/json",
	},
	Body = payload,
})

if not ok or type(res) ~= "table" then
	warn("[Summer] เชื่อมต่อเซิร์ฟเวอร์โหลดไม่สำเร็จ")
	return
end

local status = tonumber(res.StatusCode or res.Status or 0) or 0
local body = type(res.Body) == "string" and res.Body or ""

if status ~= 200 then
	local message = "โหลดสคริปต์ไม่สำเร็จ (" .. tostring(status) .. ")"
	local decodedOk, data = pcall(function()
		return HttpService:JSONDecode(body)
	end)
	if decodedOk and type(data) == "table" and type(data.message) == "string" and data.message ~= "" then
		message = data.message
	end
	warn("[Summer] " .. message)
	return
end

local chunk, compileErr = loadstring(body, "${safeSlug}")
if not chunk then
	warn("[Summer] คอมไพล์สคริปต์ไม่สำเร็จ: " .. tostring(compileErr))
	return
end

if "${safeHeartbeatUrl}" ~= "" and robloxUserId ~= "" and type(task) == "table" and type(task.spawn) == "function" then
	env.__summerHbToken = sessionId
	task.spawn(function()
		while env.__summerHbToken == sessionId do
			task.wait(60)
			if env.__summerHbToken ~= sessionId then
				break
			end
			local hbOk, hbRes = pcall(requestFn, {
				Url = "${safeHeartbeatUrl}",
				Method = "POST",
				Headers = {
					["Content-Type"] = "application/json",
				},
				Body = HttpService:JSONEncode({
					slug = "${safeSlug}",
					key = userKey,
					hwid = hwid,
					sessionId = sessionId,
					robloxUserId = robloxUserId,
				}),
			})
			if hbOk and type(hbRes) == "table" then
				local hbStatus = tonumber(hbRes.StatusCode or hbRes.Status or 0) or 0
				if hbStatus == 401 or hbStatus == 403 then
					break
				end
			end
		end
	end)
end

return chunk()
`;
}
