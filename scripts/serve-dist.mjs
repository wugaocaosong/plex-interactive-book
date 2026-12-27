import { createHash } from 'node:crypto';
import { createServer, request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { createReadStream } from "node:fs";
import { stat, readFile } from "node:fs/promises";
import { authorize, clientIp, getSession, sessionAction } from './book-session.mjs';
import { resolve, relative, extname, isAbsolute } from "node:path";
import { pathToFileURL } from "node:url";
import { previewRootToken } from './preview-health.mjs';

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
  ".zip": "application/zip",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

export function createStaticServer(
  root,
  apiTarget = process.env.PLEX_API_TARGET ?? "http://127.0.0.1:5100",
  { gated = true } = {},
) {
  root = resolve(root);
  const target = apiTarget && apiTarget !== "off" ? new URL(apiTarget) : null;
  if (
    target &&
    (!["http:", "https:"].includes(target.protocol) ||
      target.username ||
      target.password ||
      target.pathname !== "/" ||
      target.search ||
      target.hash)
  )
    throw Error("PLEX_API_TARGET must be a fixed HTTP(S) origin, or off");
  return createServer(async (request, response) => {
    let url;try{url=new URL(request.url,'http://localhost');}catch{return response.writeHead(400).end();}
    const path = url.pathname;
    const session = gated && getSession(request);
    if (gated && ['/__plex/login','/__plex/register','/__plex/logout'].includes(path)) {
      return sessionAction(request,response,target,path,session);
    }
    if (request.url === '/__plex/health') {
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      const build=await readFile(resolve(root,'book-build.json'),'utf8').then(JSON.parse).catch(()=>null);
      response.end(JSON.stringify({ app: 'plex-interactive-book', rootToken: previewRootToken(root), build }));
      return;
    }
    const gateAsset = /^\/gate\/[a-zA-Z0-9_-]+\.(?:js|css|jpg|woff2)$/.test(path);
    const bootstrap = ['/sign-in','/manage'].includes(path);
    if (gated && !gateAsset && path !== '/sign-in') {
      const document = (request.headers.accept||'').includes('text/html') || path === '/' || path === '/manage';
      if (session) {
        try { await authorize(session,target,document || path==='/__plex/travel'); }
        catch(error) {
          if(error.status !== 401) return response.writeHead(503,{'Cache-Control':'no-store'}).end('PLEX account service unavailable');
        }
      }
      if (!getSession(request)) {
        if(document) return response.writeHead(302,{'Location':'/sign-in?next='+encodeURIComponent(path+url.search),'Cache-Control':'no-store'}).end();
        return response.writeHead(401,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({code:40101,message:'请先登录 PLEX'}));
      }
      if(path === '/manage' && !['admin','teacher'].includes(session.user.role)) return response.writeHead(403).end('需要教师或管理员账号');
    }
    // Check the live cookie against the document's pinned account before issuing a
    // travel edition or importing field notes. No identifiers or credentials in the HTML.
    if (path==='/__plex/travel') {
      const headers={'Cache-Control':'private, no-store','Content-Type':'application/json; charset=utf-8'};
      if(!gated || !session || !target || request.method!=='GET') return response.writeHead(403,headers).end();
      if(request.headers['x-plex-account'] !== String(session.user.id)) return response.writeHead(409,headers).end();
      const owner=createHash('sha256').update('travel-v1|'+target.origin+'|'+session.user.id).digest('hex');
      return response.writeHead(200,headers).end(JSON.stringify({owner}));
    }
    if (path==='/__plex/demo-records') {
      if(!gated || !session || session.user.username!=='GeniusPilot' || String(session.user.id)!==process.env.PLEX_DEMO_ID)
        return response.writeHead(404).end()
      try{
        const data=await readFile(resolve(import.meta.dirname,'../output/GeniusPilot-backup.json'))
        return response.writeHead(200,{'Content-Type':'application/json','Cache-Control':'private, no-store'}).end(data)
      }catch{return response.writeHead(404).end()}
    }
    if (gated && bootstrap) request.url='/gate/index.html';
    if (request.url === "/api" || request.url?.startsWith("/api/")) {
      const unavailable = () => {
        if (response.destroyed || response.writableEnded) return;
        if (!response.headersSent)
          response.writeHead(503, {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
          });
        response.end(
          JSON.stringify({
            code: 50301,
            message: "PLEX 在线服务不可用；本机学习可继续。",
            data: null,
          }),
        );
      };
      if (!target) {
        request.resume();
        unavailable();
        return;
      }
      if (!request.url.startsWith("/api/v1/")) {
        response.writeHead(404).end();
        return;
      }
      const headers = { ...request.headers, host: target.host };
      delete headers.connection;
      delete headers["proxy-authorization"];
      delete headers.cookie;
      delete headers.forwarded;
      delete headers['x-real-ip'];
      headers['x-forwarded-for'] = clientIp(request);
      if (gated && session) {
        if(request.headers['x-plex-account'] && request.headers['x-plex-account']!==String(session.user.id)) return response.writeHead(401).end();
        if (!['GET','HEAD'].includes(request.method) && request.headers.origin && request.headers.origin !== 'http://'+request.headers.host && request.headers.origin !== 'https://'+request.headers.host) return response.writeHead(403).end();
        if (path.startsWith('/api/v1/auth/')) return response.writeHead(403).end();
        headers.authorization='Bearer '+session.access;
      }
      const proxy = (target.protocol === "https:" ? httpsRequest : httpRequest)(
        {
          protocol: target.protocol,
          hostname: target.hostname,
          port: target.port,
          method: request.method,
          path: request.url,
          headers,
          timeout: 95000,
        },
        (upstream) => {
          response.writeHead(upstream.statusCode || 502, {
            ...upstream.headers,
            "Cache-Control": "no-store",
          });
          upstream.pipe(response);
        },
      );
      proxy.on("error", unavailable);
      proxy.on("timeout", () => proxy.destroy());
      request.on("aborted", () => proxy.destroy());
      response.on("close", () => proxy.destroy());
      request.pipe(proxy);
      return;
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(
        new URL(request.url, "http://localhost").pathname,
      );
    } catch {
      response.writeHead(400).end();
      return;
    }
    if (pathname.includes("\0")) {
      response.writeHead(400).end();
      return;
    }
    const requested = resolve(root, "." + pathname);
    const within = relative(root, requested);
    if (
      within === ".." ||
      within.startsWith("../") ||
      within.startsWith("..\\") ||
      isAbsolute(within)
    ) {
      response.writeHead(403).end();
      return;
    }
    const normalizedPath = pathname.replace(/\/index(?:\.html)?$/, "/");
    const normalized = resolve(root, "." + normalizedPath);
    const candidates = normalizedPath.endsWith("/")
      ? [resolve(normalized, "index.html")]
      : [requested, requested + ".html", resolve(requested, "index.html")];
    for (const file of candidates) {
      const info = await stat(file).catch(() => null);
      if (!info?.isFile()) continue;
      if(gated && extname(file)==='.html' && path!=='/sign-in' && session) {
        const user=JSON.stringify(session.user).replace(/</g,'\\u003c');
        const html=(await readFile(file,'utf8')).replace('<head>',()=>'<head><script>window.__PLEX_BOOK_SESSION__=true;sessionStorage.setItem("plex-account",JSON.stringify('+user+'));sessionStorage.removeItem("plex-session");</script>');
        response.writeHead(200,{'Content-Type':mime['.html'],'Cache-Control':'private, no-store','Vary':'Cookie'});
        return response.end(request.method==='HEAD'?undefined:html);
      }
      response.writeHead(200, {
        "Content-Type": mime[extname(file)] || "application/octet-stream",
        "Content-Length": info.size,
        "Cache-Control": gated && !gateAsset ? "private, no-store" : "no-cache",
        "X-Content-Type-Options": "nosniff",
      });
      if (request.method === "HEAD") response.end();
      else
        createReadStream(file)
          .on("error", () => response.destroy())
          .pipe(response);
      return;
    }
    response
      .writeHead(404, { "Content-Type": "text/plain; charset=utf-8" })
      .end("Not found");
  });
}

if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const root = resolve(process.env.PLEX_BOOK_DIST || resolve(import.meta.dirname, "../web/.vitepress/dist"));
  const args = process.argv.slice(2);
  const port = Number(args[0] === "--port" ? args[1] : 5190);
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw Error("Port must be between 1024 and 65535");
  if (!(await stat(resolve(root, "index.html")).catch(() => null)))
    throw Error(
      "Build missing. Run npm run build, or extract the complete release ZIP.",
    );
  const server = createStaticServer(root);
  server.on("error", (error) => {
    console.error(
      error.code === "EADDRINUSE"
        ? `Port ${port} is in use. Try: node scripts/serve-dist.mjs --port ${port + 1}`
        : error.message,
    );
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () =>
    console.log(
      `PLEX preview: http://127.0.0.1:${port}/\nPress Ctrl+C to stop. No dependency installation required.`,
    ),
  );
}
