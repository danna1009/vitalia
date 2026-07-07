export async function register() {
  if (process.env.NODE_ENV === "development") {
    // Bypass SSL for corporate/university proxies
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  }
}
