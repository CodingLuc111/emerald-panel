import http from "node:http";

// Test double for the Discord API: behaviour is picked by the token prefix.
const server = http.createServer((req, res) => {
  const token = String(req.headers.authorization ?? "");
  const send = (status, body, headers = {}) => {
    res.writeHead(status, { "content-type": "application/json", ...headers });
    res.end(body === null ? "" : JSON.stringify(body));
  };

  if (req.url.startsWith("/invites/")) {
    if (!token) return send(200, { guild: { id: "1", name: "Mock Server" }, channel: { name: "welcome" } });
    if (token.startsWith("joined")) return send(200, { guild: { id: "1", name: "Mock" }, channel: { name: "c" } });
    if (token.startsWith("already")) return send(200, {});
    if (token.startsWith("invalid")) return send(401, { message: "401: Unauthorized", code: 0 });
    if (token.startsWith("captcha")) return send(400, { captcha_key: ["a"], captcha_sitekey: "b", captcha_service: "hcaptcha" });
    if (token.startsWith("limit")) return send(400, { message: "You are at the 100 server limit.", code: 30001 });
    if (token.startsWith("soft")) {
      soft = !soft;
      return soft ? send(429, { message: "You are being rate limited.", retry_after: 1 }) : send(200, { guild: {}, channel: {} });
    }
    if (token.startsWith("storm")) {
      const n = (hits.get(token) ?? 0) + 1;
      hits.set(token, n);
      if (n <= 2) return send(429, { message: "You are being rate limited.", retry_after: 1 }, { "retry-after": "1" });
      return send(200, { guild: {}, channel: {} });
    }
    if (token.startsWith("flaky")) return send(500, { message: "Server Error", code: 0 });
    return send(404, { message: "Unknown Invite", code: 10006 });
  }
  if (req.url.startsWith("/users/@me")) return send(200, { username: "mockuser", discriminator: "0" });
  return send(404, {});
});

let soft = false;
const hits = new Map();
server.listen(3199, () => console.log("mock up"));
