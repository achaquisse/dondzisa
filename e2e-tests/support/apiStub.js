let createMockServer;

async function loadMockServer() {
  if (!createMockServer) ({ createMockServer } = await import("../../src/data/mockServer.ts"));
  return createMockServer;
}

const problem = (status, title) => ({
  status,
  contentType: "application/problem+json",
  body: JSON.stringify({ title, status }),
});

export async function installApiStub(page, { failGets = 0, failPuts = 0, putStatus = 500 } = {}) {
  const server = (await loadMockServer())();
  const state = { getFailuresLeft: failGets, putFailuresLeft: failPuts, gets: 0, puts: 0 };
  const consume = (key) => {
    if (state[key] === Infinity || state[key] > 0) {
      state[key] -= 1;
      return true;
    }
    return false;
  };

  await page.route((url) => url.pathname.startsWith("/api/"), async (route) => {
    const request = route.request();
    const method = request.method();
    const { pathname } = new URL(request.url());
    const isSelf = pathname.endsWith("/api/users/self");

    if (method === "GET" && !isSelf) {
      state.gets += 1;
      if (consume("getFailuresLeft")) return route.fulfill(problem(503, "Service Unavailable"));
    }
    // Remembering the user's centre is not one of the user's own changes.
    const isLastCentre = pathname.endsWith("/api/users/self/last-centre");
    if ((method === "PUT" || method === "DELETE") && !isLastCentre) {
      state.puts += 1;
      if (consume("putFailuresLeft")) return route.fulfill(problem(putStatus, "Rejected by server"));
    }

    const response = server.handle({
      method,
      url: request.url(),
      headers: request.headers(),
      body: request.postData(),
    });
    return route.fulfill({
      status: response.status,
      headers: response.headers,
      body: response.body === undefined ? "" : JSON.stringify(response.body),
    });
  });

  return {
    state,
    heal() {
      state.getFailuresLeft = 0;
      state.putFailuresLeft = 0;
    },
  };
}
