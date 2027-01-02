import assert from "node:assert/strict";
import { test } from "node:test";
import { createUpdater } from "./updater.ts";

class FakeWorker extends EventTarget {
  state = "installing";
  messages: unknown[] = [];
  postMessage(message: unknown) {
    this.messages.push(message);
  }
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

class FakeRegistration extends EventTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  /** The browser finds a new version, downloads it and keeps it waiting. */
  download() {
    const worker = new FakeWorker();
    this.installing = worker;
    this.dispatchEvent(new Event("updatefound"));
    this.installing = null;
    this.waiting = worker;
    worker.become("installed");
    return worker;
  }
}

class FakeContainer extends EventTarget {
  controller: unknown;
  registration = new FakeRegistration();
  constructor(controlled: boolean) {
    super();
    this.controller = controlled ? {} : null;
  }
  async register() {
    return this.registration;
  }
  takeControl() {
    this.controller = {};
    this.dispatchEvent(new Event("controllerchange"));
  }
}

async function setUp({ controlled = true, untouched = false } = {}) {
  const container = new FakeContainer(controlled);
  let reloads = 0;
  const updater = createUpdater({
    container: container as never,
    reload: () => reloads++,
    untouched: () => untouched,
    timeoutMs: 5,
  });
  await updater.start("/sw.js");
  return { container, updater, reloads: () => reloads };
}

test("a new version waits until it is applied, then the page reloads", async () => {
  const { container, updater, reloads } = await setUp();
  let notified = 0;
  updater.subscribe(() => notified++);
  assert.equal(updater.isReady(), false);

  const worker = container.registration.download();
  assert.equal(updater.isReady(), true);
  assert.equal(notified, 1);
  assert.deepEqual(worker.messages, []);
  assert.equal(reloads(), 0);

  updater.apply();
  updater.apply();
  assert.deepEqual(worker.messages, [{ type: "SKIP_WAITING" }]);
  assert.equal(reloads(), 0);
  container.takeControl();
  assert.equal(reloads(), 1);
});

test("the page reloads once, even when the new version is slow", async () => {
  const { container, updater, reloads } = await setUp();
  container.registration.download();
  updater.apply();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(reloads(), 1);
  container.takeControl();
  assert.equal(reloads(), 1);
});

test("a page nobody used yet moves to the new version by itself", async () => {
  const { container } = await setUp({ untouched: true });
  const worker = container.registration.download();
  assert.deepEqual(worker.messages, [{ type: "SKIP_WAITING" }]);
});

test("the first installation is not an update", async () => {
  const { container, updater, reloads } = await setUp({
    controlled: false,
    untouched: true,
  });
  container.registration.download();
  container.takeControl();
  assert.equal(updater.isReady(), false);
  assert.equal(reloads(), 0);
});

test("a version applied in another tab does not reload this one", async () => {
  const { container, updater, reloads } = await setUp();
  container.takeControl();
  assert.equal(updater.isReady(), true);
  assert.equal(reloads(), 0);
  updater.apply();
  assert.equal(reloads(), 1);
});

test("the page reloads even if the new version does not take over", async () => {
  const { container, updater, reloads } = await setUp();
  container.registration.download();
  updater.apply();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(reloads(), 1);
});
