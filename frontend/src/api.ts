export class Api {
  token = "";
  async request(path: string, method = "GET", body?: any): Promise<any> {
    const multipart = body instanceof FormData;
    const res = await fetch("/api/" + path, {
      method,
      signal: AbortSignal.timeout(multipart ? 60000 : 15000),
      headers: {
        ...(this.token ? { Authorization: "Bearer " + this.token } : {}),
        ...(multipart ? {} : { "Content-Type": "application/json" }),
      },
      body: multipart ? body : JSON.stringify(body),
    }).catch(() => {
      throw Error("Connection interrupted or timed out. Please retry.");
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const first = Object.entries(data.errors || {})[0] as
        [string, string[]] | undefined;
      throw {
        status: res.status,
        field: data.field || first?.[0].split(".").pop()?.toLowerCase(),
        message:
          data.message ||
          first?.[1][0] ||
          (res.status === 401
            ? "Sign in again."
            : res.status === 429
              ? "Too many attempts. Retry in a minute."
              : "Request failed (" + res.status + "). Please retry."),
      };
    }
    return data;
  }
}
