const fs = require("fs");

const ITEMS = [
  // 1. Google Play приложения (3)
  {
    id: "revo-uninstaller-android",
    name: "Revo Uninstaller (Android)",
    category: "play",
    url: "https://play.google.com/store/apps/details?id=com.vsrevogroup.revouninstaller&hl=en"
  },
  {
    id: "revo-app-manager-android",
    name: "Revo App Manager (Android)",
    category: "play",
    url: "https://play.google.com/store/apps/details?id=com.vsrevogroup.app.file.manager.usage.permission.restrain.explore.optimizer.analyzer.scan.phone&hl=en"
  },
  {
    id: "revo-permission-analyzer-android",
    name: "Revo Permission Analyzer (Android)",
    category: "play",
    url: "https://play.google.com/store/apps/details?id=com.vsrevogroup.revoapppermissions&hl=en"
  },

  // 2. Директни .exe файлове (4)
  {
    id: "revo-uninstaller-free-exe",
    name: "Revo Uninstaller Free v2.7.5 (.exe)",
    category: "file",
    url: "https://revouninstaller.b-cdn.net/ruf275/revosetup.exe"
  },
  {
    id: "revo-uninstaller-fallback-exe",
    name: "Revo Uninstaller Free - общ (.exe)",
    category: "file",
    url: "https://revouninstaller.b-cdn.net/revosetup.exe"
  },
  {
    id: "revo-uninstaller-pro-exe",
    name: "Revo Uninstaller Pro v5.5.6 (.exe)",
    category: "file",
    url: "https://revouninstaller.b-cdn.net/rup556/RevoUninProSetup.exe"
  },
  {
    id: "revo-reg-cleaner-free-exe",
    name: "Revo Registry Cleaner Free v2.2.9 (.exe)",
    category: "file",
    url: "https://revoregcleaner.b-cdn.net/rrc229/RevoRegCleanerFreeSetup.exe"
  },

  // 3. Официални страници за изтегляне (3)
  {
    id: "revo-download-page",
    name: "Revo Downloads (обща страница)",
    category: "page",
    url: "https://www.revouninstaller.com/revo-uninstaller-free-download/"
  },
  {
    id: "revo-free-page",
    name: "Revo Uninstaller Free (страница)",
    category: "page",
    url: "https://www.revouninstaller.com/products/revo-uninstaller-free/"
  },
  {
    id: "revo-pro-page",
    name: "Revo Uninstaller Pro (страница)",
    category: "page",
    url: "https://www.revouninstaller.com/products/revo-uninstaller-pro/"
  }
];

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9"
};

async function checkItem(item) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    if (item.category === "file") {
      let res = await fetch(item.url, {
        method: "HEAD",
        headers: HEADERS,
        signal: controller.signal
      });

      if (res.status === 405) {
        res = await fetch(item.url, {
          method: "GET",
          headers: { ...HEADERS, Range: "bytes=0-0" },
          signal: controller.signal
        });
      }

      const bytes = res.headers.get("content-length");
      const sizeMB =
        bytes && parseInt(bytes, 10) > 100
          ? `${(parseInt(bytes, 10) / (1024 * 1024)).toFixed(1)} MB`
          : null;

      const available = res.status === 200 || res.status === 206;

      return {
        id: item.id,
        name: item.name,
        category: item.category,
        url: item.url,
        status: res.status,
        available,
        size: sizeMB,
        text: available
          ? sizeMB
            ? `Ready (${sizeMB})`
            : "Ready for download"
          : `Не е налично (${res.status})`
      };
    }

    const res = await fetch(item.url, {
      method: "GET",
      headers: HEADERS,
      signal: controller.signal
    });

    const html = await res.text();
    const notFound =
      item.category === "play" &&
      (html.includes("We're sorry, the requested URL was not found") ||
        html.includes("Requested URL was not found"));

    const available = res.status === 200 && !notFound;

    return {
      id: item.id,
      name: item.name,
      category: item.category,
      url: item.url.replace("&hl=en", ""),
      status: res.status,
      available,
      text: available
        ? item.category === "play"
          ? "Ready for download"
          : "Активна (200)"
        : `Не е налично (${res.status})`
    };
  } catch (err) {
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      url: item.url.replace("&hl=en", ""),
      status: 0,
      available: false,
      text: "Грешка при проверка"
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const results = await Promise.all(ITEMS.map(checkItem));
  const payload = {
    updatedAt: new Date().toISOString(),
    total: results.length,
    availableCount: results.filter((r) => r.available).length,
    items: results
  };

  fs.writeFileSync("status.json", JSON.stringify(payload, null, 2), "utf8");
  console.log(`Готово: ${payload.availableCount}/${payload.total} налични.`);
}

main();
