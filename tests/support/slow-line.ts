// Slow internet for the browser tests: a line in front of the site, on which
// all answers together get only so many bits. Unlike a changed
// `navigator.connection`, it really makes the videos late.
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { base } from "./film-page";

export interface Answer {
  path: string;
  /** The first byte that the browser asked for. */
  from: number;
  status?: number;
  /** Bytes sent so far. */
  sent: number;
  /** Still being sent. */
  open: boolean;
}

interface Sending {
  answer: Answer;
  source: IncomingMessage;
  target: ServerResponse;
  parts: Buffer[];
  waiting: number;
  complete: boolean;
}

const TICK_MS = 20;
/** The site answers faster than the line sends; more than this waits at the site. */
const ENOUGH = 256_000;

export class SlowLine {
  /** Kilobits a second for everything together. Can be changed at any time. */
  kbps = Infinity;
  readonly answers: Answer[] = [];
  url = "";
  private sending: Sending[] = [];
  private readonly server = http.createServer((request, response) => this.answer(request, response));
  private clock?: NodeJS.Timeout;
  private last = 0;
  private left = 0;

  static async open(): Promise<SlowLine> {
    const line = new SlowLine();
    await new Promise<void>((ready) => line.server.listen(0, ready));
    line.url = `http://localhost:${(line.server.address() as AddressInfo).port}`;
    line.last = Date.now();
    line.clock = setInterval(() => line.tick(), TICK_MS);
    return line;
  }

  close() {
    clearInterval(this.clock);
    this.server.closeAllConnections();
    this.server.close();
  }

  /** What the browser asked for of one file. */
  of(path: string): Answer[] {
    return this.answers.filter((answer) => answer.path === path);
  }

  private answer(request: IncomingMessage, target: ServerResponse) {
    const { hostname, port, host } = new URL(base);
    const path = new URL(request.url ?? "/", base).pathname;
    const answer: Answer = { path, from: Number(/bytes=(\d+)/.exec(request.headers.range ?? "")?.[1] ?? 0), sent: 0, open: true };
    this.answers.push(answer);
    target.on("close", () => (answer.open = false));
    const forward = http.request(
      { hostname, port: port || 80, path: request.url, method: request.method, headers: { ...request.headers, host } },
      (source) => {
        answer.status = source.statusCode;
        target.writeHead(source.statusCode ?? 502, source.headers);
        target.flushHeaders();
        const item: Sending = { answer, source, target, parts: [], waiting: 0, complete: false };
        source.on("data", (part: Buffer) => {
          item.parts.push(part);
          item.waiting += part.length;
          if (item.waiting > ENOUGH) source.pause();
        });
        source.on("end", () => (item.complete = true));
        source.on("error", () => target.destroy());
        target.on("close", () => {
          this.sending = this.sending.filter((other) => other !== item);
          source.destroy();
        });
        this.sending.push(item);
      }
    );
    forward.on("error", () => target.destroy());
    request.pipe(forward);
  }

  private tick() {
    const now = Date.now();
    let bytes = this.kbps === Infinity ? Infinity : this.left + ((now - this.last) * this.kbps) / 8;
    this.last = now;
    const ready = () => this.sending.filter((item) => item.waiting > 0 && !item.target.writableNeedDrain);
    for (let items = ready(); items.length > 0 && bytes >= 1; items = ready()) {
      const share = Math.max(1, Math.floor(bytes / items.length));
      for (const item of items) bytes -= this.send(item, Math.min(share, bytes));
    }
    // What is left of a byte counts for the next time; an unused line saves nothing.
    this.left = Number.isFinite(bytes) ? Math.min(bytes, 1) : 0;
    for (const item of this.sending.filter(({ complete, waiting }) => complete && waiting === 0)) item.target.end();
  }

  private send(item: Sending, most: number): number {
    let sent = 0;
    while (item.parts.length > 0 && most - sent >= 1) {
      const [part] = item.parts;
      const now = part.subarray(0, Math.floor(Math.min(part.length, most - sent)));
      if (now.length === part.length) item.parts.shift();
      else item.parts[0] = part.subarray(now.length);
      item.target.write(now);
      sent += now.length;
    }
    item.waiting -= sent;
    item.answer.sent += sent;
    if (item.waiting < ENOUGH / 2 && !item.complete) item.source.resume();
    return sent;
  }
}
