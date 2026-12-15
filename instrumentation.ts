// Первый посетитель не должен ждать, пока откроются соединения с поиском
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { search } = await import("./lib/search");
  const { EMPTY } = await import("./lib/state");
  await Promise.all(Array.from({ length: 8 }, (_, i) => search({ ...EMPTY, cat: i + 1 }))).catch(() => {});
}
