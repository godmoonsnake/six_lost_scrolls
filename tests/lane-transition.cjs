module.exports = async function visit(page, index) {
  await page.waitForSelector("body[data-scene=lane]");
  await page.keyboard.press("m");
  await page.click("[data-do=warp" + index + "]");
  await page.keyboard.press("e");
  await page.click("[data-do=door]");
  await page.waitForSelector("body:not([data-scene=lane])");
};
