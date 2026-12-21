// Local integration fixtures, never enabled by the app.
if (
  !process.env.DATABASE_URL.endsWith("/six_test") ||
  process.env.TELEGRAM_TOKEN !== "TEST"
)
  throw Error("Isolated test database required");
const net = require("net"),
  http = require("http");
net
  .createServer((sock) => {
    sock.setEncoding("utf8");
    sock.write("220 localhost ESMTP\r\n");
    let raw = "",
      data = false;
    sock.on("data", (chunk) => {
      raw += chunk;
      while (raw.includes("\r\n")) {
        const end = raw.indexOf("\r\n"),
          line = raw.slice(0, end);
        raw = raw.slice(end + 2);
        if (data && line !== ".") continue;
        if (line === ".") {
          data = false;
          console.log("Accepted email");
        }
        if (line === "DATA") {
          data = true;
          sock.write("354 go\r\n");
        } else if (line === "QUIT") sock.end("221 bye\r\n");
        else sock.write("250 OK\r\n");
      }
    });
  })
  .listen(2525, "127.0.0.1");
http
  .createServer((req, res) => {
    let s = "";
    req.on("data", (c) => (s += c));
    req.on("end", () => {
      const body = JSON.parse(s);
      if (!body.text || !(body.to || body.chat_id)) res.writeHead(400);
      else console.log("Accepted " + (body.to ? "SMS" : "Telegram"));
      res.end('{"ok":true}');
    });
  })
  .listen(3211);
const original = global.fetch;
global.fetch = (url, opts) =>
  original(
    String(url).startsWith("https://api.telegram.org/")
      ? "http://127.0.0.1:3211/telegram"
      : url,
    opts,
  );
