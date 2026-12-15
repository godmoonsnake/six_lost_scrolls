module.exports = {
  packagerConfig: {
    asar: true,
    extraResource:
      process.env.SCROLLS_LOCAL_HINTS === "0" ? [] : ["production/chotu"],
    executableName: "SixLostScrolls",
    ignore: /^\/(?!dist($|\/)|desktop($|\/)|package\.json$|node_modules($|\/))/,
  },
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      config: { name: "SixLostScrolls", setupExe: "SixLostScrolls-Setup.exe" },
    },
  ],
};
