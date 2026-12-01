/*
 * GameVV view loader
 * Load the separated HTML fragments first, then start the existing game modules.
 * This preserves the expected DOM IDs before legacy.js initializes.
 */

const VIEW_CONFIG = [
  { slot: "auth", path: "views/auth.html", expectedRootId: "authScreen" },
  { slot: "admin", path: "views/admin.html", expectedRootId: "adminScreen" },
  { slot: "guest", path: "views/guest.html", expectedRootId: "guestScreen" },
  {
    slot: "leaderboard",
    path: "views/leaderboard.html",
    expectedRootId: "leaderboardScreen",
  },
];

async function fetchView(config) {
  const response = await fetch(config.path, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Không tải được ${config.path} (HTTP ${response.status})`);
  }

  const html = await response.text();
  const template = document.createElement("template");
  template.innerHTML = html.trim();

  const elements = [...template.content.children];
  if (elements.length !== 1 || elements[0].id !== config.expectedRootId) {
    throw new Error(
      `${config.path} phải chứa đúng một phần tử gốc có id="${config.expectedRootId}".`,
    );
  }

  return { config, fragment: template.content };
}

function showStartupError(error) {
  console.error("GameVV không thể khởi tạo giao diện:", error);

  const notice = document.createElement("section");
  notice.setAttribute("role", "alert");
  notice.style.cssText =
    "max-width:760px;margin:24px auto;padding:16px;border:1px solid #ef4444;border-radius:12px;background:#2a1118;color:#fff;font:14px/1.6 system-ui,sans-serif;";
  notice.innerHTML = `
    <strong>Không tải được giao diện GameVV.</strong>
    <p style="margin:8px 0">${String(error.message || error)}</p>
    <p style="margin:0">Hãy kiểm tra các file trong thư mục <code>views/</code> và chạy website bằng Live Server hoặc GitHub Pages, không mở trực tiếp bằng đường dẫn <code>file://</code>.</p>
  `;

  const container = document.querySelector(".container") || document.body;
  container.prepend(notice);
}

async function startGameVV() {
  try {
    // Fetch every fragment before inserting any of them, avoiding half-loaded UI.
    const loadedViews = await Promise.all(VIEW_CONFIG.map(fetchView));

    for (const { config, fragment } of loadedViews) {
      const slot = document.querySelector(`[data-view-slot="${config.slot}"]`);
      if (!slot) {
        throw new Error(`Không tìm thấy vị trí chèn giao diện: ${config.slot}`);
      }
      slot.replaceWith(fragment);
    }

    // Preserve the original script order: game logic first, reward Easter Egg second.
    await import("./legacy.js");
    await import("./features/celebration.js");
  } catch (error) {
    showStartupError(error);
  }
}

startGameVV();
