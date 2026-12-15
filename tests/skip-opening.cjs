module.exports = async function skipOpening(p) {
  await p.waitForSelector(
    "body[data-scene=boot],body[data-scene=title],body[data-scene=cold]",
  );
  if (!(await p.locator("body[data-scene=title]").count()))
    await p.click("[data-do=skip]");
  await p.waitForSelector("body[data-scene=title]");
};
