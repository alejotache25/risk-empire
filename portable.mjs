import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
const asset = (path) => readFileSync("dist/" + path, "utf8");
const css = asset(html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]);
const js = asset(html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1]);
const standalone = html
  .replace(/<script type="module"[^>]+><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]+>/, () => "<style>" + css + "</style>")
  .replace(
    "</body>",
    () =>
      '<script type="module">' +
      js.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
writeFileSync("dist/Imperios-de-Bruma.html", standalone);
